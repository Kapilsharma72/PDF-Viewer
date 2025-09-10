import { useState } from 'react';
import { uploadPdf } from '../services/api';
import toast from 'react-hot-toast';

interface ImportMetaEnv {
  VITE_API_URL: string;
}

interface ImportMeta {
  env: ImportMetaEnv;
}

export const usePdfUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{
    fileId: string;
    fileName: string;
    fileUrl: string;
  } | null>(null);

  const upload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return null;
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File size must be less than 25MB');
      return null;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('pdf', file);

      const response = await uploadPdf(formData);
      const fileUrl = `${import.meta.env.VITE_API_URL}/api/upload/${response.fileId}`;
      
      const fileData = {
        fileId: response.fileId,
        fileName: response.fileName,
        fileUrl
      };
      
      setUploadedFile(fileData);
      toast.success('PDF uploaded successfully!');
      return fileData;
    } catch (error) {
      toast.error('Failed to upload PDF');
      console.error(error);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const reset = () => {
    setUploadedFile(null);
  };

  return {
    upload,
    uploading,
    uploadedFile,
    reset
  };
};
