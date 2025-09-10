import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';

class AIService {
  constructor() {
    this.geminiClient = process.env.GEMINI_API_KEY 
      ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
      : null;
    
    this.groqClient = process.env.GROQ_API_KEY
      ? new Groq({ apiKey: process.env.GROQ_API_KEY })
      : null;
  }

  async extractWithGemini(textContent) {
    if (!this.geminiClient) {
      throw new Error('Gemini API key not configured');
    }

    try {
      const model = this.geminiClient.getGenerativeModel({ model: 'gemini-pro' });
      
      const prompt = this.buildExtractionPrompt(textContent);
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in Gemini response');
      }
      
      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.error('Gemini extraction error:', error);
      throw new Error(`Gemini extraction failed: ${error.message}`);
    }
  }

  async extractWithGroq(textContent) {
    if (!this.groqClient) {
      throw new Error('Groq API key not configured');
    }

    try {
      const prompt = this.buildExtractionPrompt(textContent);
      
      const completion = await this.groqClient.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an invoice data extraction assistant. Extract structured data from the provided text and return it as valid JSON.'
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
      return JSON.parse(responseContent);
    } catch (error) {
      console.error('Groq extraction error:', error);
      throw new Error(`Groq extraction failed: ${error.message}`);
    }
  }

  buildExtractionPrompt(textContent) {
    return `
      Extract invoice information from the following text and return ONLY valid JSON with no additional text or explanation.
      
      Text to analyze:
      ${textContent}
      
      Return the data in this EXACT JSON structure:
      {
        "vendor": {
          "name": "string or null",
          "address": "string or null",
          "taxId": "string or null"
        },
        "invoice": {
          "number": "string or null",
          "date": "YYYY-MM-DD format or null",
          "currency": "USD/EUR/GBP etc or USD default",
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
      
      Important rules:
      - Use null for missing string values
      - Use 0 for missing numeric values
      - Ensure dates are in YYYY-MM-DD format
      - Extract all line items if present
      - Calculate totals if not explicitly stated
      - Return ONLY the JSON object, no markdown or explanations
    `;
  }

  async extractInvoiceData(textContent, model = 'gemini') {
    const normalizedModel = model.toLowerCase();
    
    switch (normalizedModel) {
      case 'gemini':
        return await this.extractWithGemini(textContent);
      case 'groq':
        return await this.extractWithGroq(textContent);
      default:
        throw new Error(`Unsupported AI model: ${model}`);
    }
  }

  validateExtractedData(data) {
    // Ensure required structure exists
    const validatedData = {
      vendor: {
        name: data?.vendor?.name || '',
        address: data?.vendor?.address || '',
        taxId: data?.vendor?.taxId || ''
      },
      invoice: {
        number: data?.invoice?.number || '',
        date: data?.invoice?.date || '',
        currency: data?.invoice?.currency || 'USD',
        subtotal: parseFloat(data?.invoice?.subtotal) || 0,
        taxPercent: parseFloat(data?.invoice?.taxPercent) || 0,
        total: parseFloat(data?.invoice?.total) || 0,
        poNumber: data?.invoice?.poNumber || '',
        poDate: data?.invoice?.poDate || '',
        lineItems: Array.isArray(data?.invoice?.lineItems) 
          ? data.invoice.lineItems.map(item => ({
              description: item.description || '',
              unitPrice: parseFloat(item.unitPrice) || 0,
              quantity: parseFloat(item.quantity) || 0,
              total: parseFloat(item.total) || 0
            }))
          : []
      }
    };

    // Calculate total if not provided
    if (validatedData.invoice.total === 0 && validatedData.invoice.subtotal > 0) {
      const taxAmount = validatedData.invoice.subtotal * (validatedData.invoice.taxPercent / 100);
      validatedData.invoice.total = validatedData.invoice.subtotal + taxAmount;
    }

    return validatedData;
  }
}

export default new AIService();