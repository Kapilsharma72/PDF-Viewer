import React, { useState } from 'react';
import { X, Sparkles, Cpu } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ExtractModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExtract: (model: 'gemini' | 'groq') => void;
}

const ExtractModal: React.FC<ExtractModalProps> = ({ isOpen, onClose, onExtract }) => {
  const [selectedModel, setSelectedModel] = useState<'gemini' | 'groq'>('gemini');

  const handleExtract = () => {
    onExtract(selectedModel);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-gray-800 rounded-2xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Choose AI Model</h2>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
              <p className="text-white/80 mt-2">Select an AI model to extract invoice data</p>
            </div>

            <div className="p-6 space-y-4">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedModel('gemini')}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedModel === 'gemini'
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-gray-700 hover:border-gray-600'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-500/20 rounded-lg">
                    <Sparkles className="w-6 h-6 text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-white mb-1">Gemini Pro</h3>
                    <p className="text-sm text-gray-400">
                      Google's advanced AI model with high accuracy for document processing
                    </p>
                  </div>
                  <input
                    type="radio"
                    checked={selectedModel === 'gemini'}
                    onChange={() => setSelectedModel('gemini')}
                    className="mt-1"
                  />
                </div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedModel('groq')}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedModel === 'groq'
                    ? 'border-purple-500 bg-purple-500/10'
                    : 'border-gray-700 hover:border-gray-600'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-purple-500/20 rounded-lg">
                    <Cpu className="w-6 h-6 text-purple-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-white mb-1">Groq LPU</h3>
                    <p className="text-sm text-gray-400">
                      Ultra-fast inference with Mixtral model for quick results
                    </p>
                  </div>
                  <input
                    type="radio"
                    checked={selectedModel === 'groq'}
                    onChange={() => setSelectedModel('groq')}
                    className="mt-1"
                  />
                </div>
              </motion.div>
            </div>

            <div className="p-6 bg-gray-900/50 flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleExtract}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-all"
              >
                Extract Data
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ExtractModal;