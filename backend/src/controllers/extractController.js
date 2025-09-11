import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
// Replace pdf-parse import with our custom parser
import pdfParse from '../services/pdfParserService.js';
import { GridFSBucket } from 'mongodb';
import mongoose from 'mongoose';

const extractInvoiceUsingAI = async (req, res, next) => {
  try {
    const { fileId, model = 'gemini' } = req.body;

    console.log('Starting extraction for fileId:', fileId, 'with model:', model);

    // Retrieve PDF from GridFS
    const bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: 'pdfs'
    });

    const files = await bucket.find({ 'metadata.fileId': fileId }).toArray();
    if (!files || files.length === 0) {
      console.error('File not found in database:', fileId);
      return res.status(404).json({ 
        success: false,
        error: 'File not found' 
      });
    }

    console.log('File found in database:', files[0].filename);

    // Download PDF from GridFS
    const downloadStream = bucket.openDownloadStream(files[0]._id);
    const chunks = [];
    
    for await (const chunk of downloadStream) {
      chunks.push(chunk);
    }
    
    const buffer = Buffer.concat(chunks);
    console.log('PDF downloaded, size:', buffer.length, 'bytes');

    // Extract text using our custom parser
    let pdfData;
    try {
      console.log('Extracting text from PDF...');
      pdfData = await pdfParse(buffer);
      console.log('Text extraction successful, length:', pdfData.text.length);
    } catch (parseError) {
      console.error('PDF parsing error:', parseError);
      
      // Fallback: create minimal text from filename and basic info
      pdfData = {
        text: `PDF Document: ${files[0].filename}\nUnable to extract text content. Please process manually.`,
        numpages: 1,
        info: {},
        metadata: {}
      };
      
      console.log('Using fallback text extraction');
    }

    const pdfText = pdfData.text;

    if (!pdfText || pdfText.length < 10) {
      return res.status(400).json({ 
        success: false,
        error: 'Unable to extract readable text from PDF. The file may be scanned or corrupted.' 
      });
    }

    console.log('PDF text extracted successfully, length:', pdfText.length);

    // Prepare extraction prompt
    const prompt = `
      Extract invoice information from the following text and return as JSON:
      
      ${pdfText}
      
      Return the data in this exact structure (use null for missing values, 0 for missing numbers):
      {
        "vendor": {
          "name": "string or null",
          "address": "string or null", 
          "taxId": "string or null"
        },
        "invoice": {
          "number": "string or null",
          "date": "YYYY-MM-DD format or null",
          "currency": "USD/EUR/etc or USD",
          "subtotal": number or 0,
          "taxPercent": number or 0,
          "total": number or 0,
          "poNumber": "string or null",
          "poDate": "YYYY-MM-DD format or null",
          "lineItems": [
            {
              "description": "string",
              "unitPrice": number,
              "quantity": number,
              "total": number
            }
          ]
        }
      }
    `;

    let extractedData;

    try {
      console.log('Starting AI extraction with model:', model);

      if (model === 'gemini') {
        if (!process.env.GEMINI_API_KEY) {
          throw new Error('Gemini API key not configured');
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const aiModel = genAI.getGenerativeModel({ model: 'gemini-pro' });
        
        const result = await aiModel.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        
        console.log('Gemini response received, length:', text.length);
        
        // Parse JSON from response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('No valid JSON found in AI response');
        }
        
        extractedData = JSON.parse(jsonMatch[0]);
        
      } else if (model === 'groq') {
        if (!process.env.GROQ_API_KEY) {
          throw new Error('Groq API key not configured');
        }

        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const completion = await groq.chat.completions.create({
          messages: [
            {
              role: 'system',
              content: 'You are an expert invoice data extraction assistant. Extract structured data and return only valid JSON.'
            },
            {
              role: 'user', 
              content: prompt
            }
          ],
          model: 'mixtral-8x7b-32768',
          temperature: 0.1,
          max_tokens: 4096,
          response_format: { type: 'json_object' }
        });
        
        const responseContent = completion.choices[0].message.content;
        console.log('Groq response received, length:', responseContent.length);
        
        extractedData = JSON.parse(responseContent);
        
      } else {
        return res.status(400).json({ 
          success: false,
          error: 'Invalid AI model specified. Use "gemini" or "groq".' 
        });
      }

      console.log('AI extraction successful');

      // Validate and clean the extracted data
      const cleanedData = {
        vendor: {
          name: extractedData.vendor?.name || '',
          address: extractedData.vendor?.address || '',
          taxId: extractedData.vendor?.taxId || ''
        },
        invoice: {
          number: extractedData.invoice?.number || '',
          date: extractedData.invoice?.date || '',
          currency: extractedData.invoice?.currency || 'USD',
          subtotal: parseFloat(extractedData.invoice?.subtotal) || 0,
          taxPercent: parseFloat(extractedData.invoice?.taxPercent) || 0,
          total: parseFloat(extractedData.invoice?.total) || 0,
          poNumber: extractedData.invoice?.poNumber || '',
          poDate: extractedData.invoice?.poDate || '',
          lineItems: Array.isArray(extractedData.invoice?.lineItems) 
            ? extractedData.invoice.lineItems.map(item => ({
                description: item.description || '',
                unitPrice: parseFloat(item.unitPrice) || 0,
                quantity: parseFloat(item.quantity) || 0,
                total: parseFloat(item.total) || 0
              }))
            : []
        }
      };

      // Auto-calculate total if not provided
      if (cleanedData.invoice.total === 0 && cleanedData.invoice.subtotal > 0) {
        const taxAmount = cleanedData.invoice.subtotal * (cleanedData.invoice.taxPercent / 100);
        cleanedData.invoice.total = cleanedData.invoice.subtotal + taxAmount;
      }

      res.json({
        success: true,
        fileId,
        model,
        extractedData: cleanedData,
        extractedAt: new Date(),
        metadata: {
          pdfPages: pdfData.numpages,
          textLength: pdfText.length,
          pdfInfo: pdfData.info
        }
      });

    } catch (aiError) {
      console.error('AI extraction error:', aiError);
      
      // Return partial success with error info
      res.status(500).json({
        success: false,
        error: `AI extraction failed: ${aiError.message}`,
        fileId,
        model,
        metadata: {
          pdfPages: pdfData.numpages,
          textLength: pdfText.length,
          extractedText: pdfText.substring(0, 500) + '...' // First 500 chars for debugging
        }
      });
    }

  } catch (error) {
    console.error('General extraction error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Extraction failed',
      details: error.stack
    });
  }
};

export { extractInvoiceUsingAI };