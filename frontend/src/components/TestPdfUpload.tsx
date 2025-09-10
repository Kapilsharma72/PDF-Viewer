import React, { useEffect } from 'react';
import { uploadPdf } from '../services/api';

const samplePdfBase64 = 
  'JVBERi0xLjQKJcfs...'; // Truncated base64 string of a minimal valid PDF

const base64ToBlob = (base64: string, type = 'application/pdf') => {
  const binary = atob(base64);
  const array = [];
  for (let i = 0; i < binary.length; i++) {
    array.push(binary.charCodeAt(i));
  }
  return new Blob([new Uint8Array(array)], { type });
};

const TestPdfUpload: React.FC = () => {
  useEffect(() => {
    const uploadTestPdf = async () => {
      try {
        const blob = base64ToBlob(samplePdfBase64);
        const formData = new FormData();
        formData.append('pdf', blob, 'test.pdf');
        const response = await uploadPdf(formData);
        console.log('Upload response:', response);
        alert('Test PDF uploaded successfully. Check console for response.');
      } catch (error) {
        console.error('Upload error:', error);
        alert('Test PDF upload failed. Check console for error.');
      }
    };
    uploadTestPdf();
  }, []);

  return <div>Testing PDF upload... Check console and alerts.</div>;
};

export default TestPdfUpload;
