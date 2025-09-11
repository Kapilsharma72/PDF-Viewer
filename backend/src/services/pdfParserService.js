// backend/src/services/pdfParserService.js
// Create this new file to replace pdf-parse

import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

class PDFParserService {
  
  // Method 1: Simple text extraction (fallback)
  async extractTextSimple(buffer) {
    try {
      // Convert buffer to string and try to extract readable text
      const text = buffer.toString('utf8');
      
      // Look for readable text patterns
      const textMatches = text.match(/[a-zA-Z0-9\s\$\.\,\-\(\)]+/g);
      
      if (textMatches && textMatches.length > 0) {
        return {
          text: textMatches.join(' ').replace(/\s+/g, ' ').trim(),
          numpages: 1,
          info: {},
          metadata: {}
        };
      }
      
      throw new Error('No readable text found');
    } catch (error) {
      throw new Error(`Simple extraction failed: ${error.message}`);
    }
  }

  // Method 2: Using pdftotext (if available)
  async extractWithPdftotext(filePath) {
    try {
      const { stdout } = await execAsync(`pdftotext "${filePath}" -`);
      return {
        text: stdout.trim(),
        numpages: 1,
        info: {},
        metadata: {}
      };
    } catch (error) {
      throw new Error(`pdftotext extraction failed: ${error.message}`);
    }
  }

  // Method 3: Manual PDF parsing (basic implementation)
  async parseBasicPDF(buffer) {
    try {
      const pdfString = buffer.toString('latin1');
      
      // Extract text between stream objects
      const textRegex = /stream\s*(.*?)\s*endstream/gs;
      const matches = pdfString.match(textRegex);
      
      if (!matches) {
        throw new Error('No text streams found');
      }

      let extractedText = '';
      
      for (const match of matches) {
        // Remove 'stream' and 'endstream' markers
        let content = match.replace(/^stream\s*/, '').replace(/\s*endstream$/, '');
        
        // Try to decode text content
        const textContent = this.decodeTextContent(content);
        if (textContent) {
          extractedText += textContent + ' ';
        }
      }

      if (!extractedText.trim()) {
        throw new Error('No readable text extracted');
      }

      return {
        text: extractedText.trim(),
        numpages: this.countPages(pdfString),
        info: this.extractInfo(pdfString),
        metadata: {}
      };
    } catch (error) {
      throw new Error(`Manual parsing failed: ${error.message}`);
    }
  }

  // Helper method to decode text content
  decodeTextContent(content) {
    try {
      // Look for readable text patterns
      const readableText = content.match(/[a-zA-Z0-9\s\$\.\,\-\(\)\[\]\/\\:;'"@#%&*+=<>?!]+/g);
      
      if (readableText) {
        return readableText.join(' ').replace(/\s+/g, ' ').trim();
      }
      
      return '';
    } catch (error) {
      return '';
    }
  }

  // Helper method to count pages
  countPages(pdfString) {
    try {
      const pageMatches = pdfString.match(/\/Type\s*\/Page[^s]/g);
      return pageMatches ? pageMatches.length : 1;
    } catch (error) {
      return 1;
    }
  }

  // Helper method to extract basic info
  extractInfo(pdfString) {
    const info = {};
    
    try {
      // Try to extract title
      const titleMatch = pdfString.match(/\/Title\s*\((.*?)\)/);
      if (titleMatch) {
        info.Title = titleMatch[1];
      }

      // Try to extract author
      const authorMatch = pdfString.match(/\/Author\s*\((.*?)\)/);
      if (authorMatch) {
        info.Author = authorMatch[1];
      }

      // Try to extract creation date
      const dateMatch = pdfString.match(/\/CreationDate\s*\((.*?)\)/);
      if (dateMatch) {
        info.CreationDate = dateMatch[1];
      }
    } catch (error) {
      console.log('Could not extract PDF info:', error.message);
    }

    return info;
  }

  // Main extraction method with fallbacks
  async extractText(bufferOrPath) {
    let buffer;
    let tempFilePath = null;

    try {
      // Handle different input types
      if (Buffer.isBuffer(bufferOrPath)) {
        buffer = bufferOrPath;
        
        // Create temporary file for tools that need file paths
        tempFilePath = `/tmp/temp_${Date.now()}.pdf`;
        fs.writeFileSync(tempFilePath, buffer);
      } else if (typeof bufferOrPath === 'string') {
        // It's a file path
        tempFilePath = bufferOrPath;
        buffer = fs.readFileSync(bufferOrPath);
      } else {
        throw new Error('Invalid input: expected Buffer or file path');
      }

      console.log('Attempting PDF text extraction...');

      // Try different extraction methods in order of preference
      const methods = [
        () => this.extractWithPdftotext(tempFilePath),
        () => this.parseBasicPDF(buffer),
        () => this.extractTextSimple(buffer)
      ];

      for (let i = 0; i < methods.length; i++) {
        try {
          console.log(`Trying extraction method ${i + 1}...`);
          const result = await methods[i]();
          
          if (result.text && result.text.length > 10) {
            console.log(`Extraction successful with method ${i + 1}`);
            console.log(`Extracted text length: ${result.text.length} characters`);
            return result;
          }
        } catch (error) {
          console.log(`Method ${i + 1} failed:`, error.message);
          
          // If this is the last method, throw the error
          if (i === methods.length - 1) {
            throw error;
          }
        }
      }

      throw new Error('All extraction methods failed');

    } catch (error) {
      console.error('PDF extraction error:', error);
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    } finally {
      // Clean up temporary file if we created one
      if (tempFilePath && bufferOrPath !== tempFilePath) {
        try {
          fs.unlinkSync(tempFilePath);
        } catch (err) {
          console.log('Could not clean up temp file:', err.message);
        }
      }
    }
  }

  // Mock the pdf-parse interface for compatibility
  async parse(buffer, options = {}) {
    return await this.extractText(buffer);
  }
}

// Export as both class and function for compatibility
const pdfParserService = new PDFParserService();

// Mock the pdf-parse function interface
const pdfParse = async (buffer, options = {}) => {
  return await pdfParserService.extractText(buffer);
};

// Add the parse method to the function
pdfParse.parse = pdfParse;

export default pdfParse;
export { PDFParserService, pdfParserService };