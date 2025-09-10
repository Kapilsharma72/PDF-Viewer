import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import pdfParse from 'pdf-parse';
import { GridFSBucket } from 'mongodb';
import mongoose from 'mongoose';

const extractInvoiceUsingAI = async (req, res, next) => {
  try {
    const { fileId, model = 'gemini' } = req.body;

    // Retrieve PDF from GridFS
    const bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: 'pdfs'
    });

    const files = await bucket.find({ 'metadata.fileId': fileId }).toArray();
    if (!files || files.length === 0) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Download and parse PDF
    const downloadStream = bucket.openDownloadStream(files[0]._id);
    const chunks = [];
    
    for await (const chunk of downloadStream) {
      chunks.push(chunk);
    }
    
    const buffer = Buffer.concat(chunks);
    const pdfData = await pdfParse(buffer);
    const pdfText = pdfData.text;

    // Prepare extraction prompt
    const prompt = `
      Extract invoice information from the following text and return as JSON:
      
      ${pdfText}
      
      Return the data in this exact structure:
      {
        "vendor": {
          "name": "string",
          "address": "string",
          "taxId": "string"
        },
        "invoice": {
          "number": "string",
          "date": "string",
          "currency": "string",
          "subtotal": number,
          "taxPercent": number,
          "total": number,
          "poNumber": "string",
          "poDate": "string",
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

    if (model === 'gemini') {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const aiModel = genAI.getGenerativeModel({ model: 'gemini-pro' });
      const result = await aiModel.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Parse JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      extractedData = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    } else if (model === 'groq') {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
      const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'mixtral-8x7b-32768',
        temperature: 0.1,
        response_format: { type: 'json_object' }
      });
      
      extractedData = JSON.parse(completion.choices[0].message.content);
    } else {
      return res.status(400).json({ error: 'Invalid AI model specified' });
    }

    res.json({
      success: true,
      fileId,
      model,
      extractedData,
      extractedAt: new Date()
    });
  } catch (error) {
    console.error('Extraction error:', error);
    next(error);
  }
};

export { extractInvoiceUsingAI };