import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, AlertCircle } from 'lucide-react';

// Brand colors
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

interface FileUploadProps {
  onFilesUploaded: (files: File[]) => void;
  isProcessing: boolean;
}

export default function FileUpload({ onFilesUploaded, isProcessing }: FileUploadProps) {
  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    if (rejectedFiles.length > 0) {
      console.warn('Some files were rejected:', rejectedFiles);
    }
    onFilesUploaded(acceptedFiles);
  }, [onFilesUploaded]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: true,
    disabled: isProcessing
  });

  return (
    <div className="w-full mx-auto mb-8">
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-2xl p-16 text-center cursor-pointer
          transition-all duration-200 ease-in-out
          ${isDragActive && !isDragReject 
            ? 'bg-white shadow-lg' 
            : isDragReject 
            ? 'border-red-400 bg-red-50'
            : 'bg-white hover:shadow-md hover:-translate-y-[1px]'
          }
          ${isProcessing ? 'cursor-not-allowed opacity-60' : ''}
        `}
        style={{
          borderColor: isDragActive && !isDragReject ? COLORS.gold : isDragReject ? '#f87171' : '#d1d5db',
          backgroundColor: 'white'
        }}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center space-y-6">
          {isDragReject ? (
            <AlertCircle className="w-16 h-16 text-red-400" />
          ) : (
            <div className={`
              w-20 h-20 rounded-full flex items-center justify-center
              transition-colors duration-200
              ${isDragActive ? 'shadow-lg' : ''}
            `}
            style={{
              backgroundColor: isDragActive ? COLORS.offWhite : COLORS.offWhite,
              border: `2px solid ${isDragActive ? COLORS.gold : '#e2e8f0'}`
            }}
          >
              {isDragActive ? (
                <FileText className="w-10 h-10" style={{ color: COLORS.gold }} />
              ) : (
                <Upload className="w-10 h-10" style={{ color: COLORS.slate }} />
              )}
            </div>
          )}
          
          <div className="space-y-3">
            {isDragReject ? (
              <p className="text-xl font-medium text-red-600">
                Only DOCX files are supported
              </p>
            ) : isDragActive ? (
              <p className="text-xl font-medium" style={{ color: COLORS.gold }}>
                Drop your DOCX files here
              </p>
            ) : (
              <div>
                <p className="text-xl font-medium" style={{ color: COLORS.navy }}>
                  {isProcessing ? 'Processing files...' : 'Drop DOCX files here or click to browse'}
                </p>
                <p className="text-base" style={{ color: COLORS.slate }}>
                  Upload one or multiple .docx documents to parse their content
                </p>
              </div>
            )}
          </div>
        </div>

        {isProcessing && (
          <div className="absolute inset-0 bg-white bg-opacity-90 rounded-2xl flex items-center justify-center">
            <div className="flex items-center space-x-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: COLORS.navy }}></div>
              <span className="font-medium text-lg" style={{ color: COLORS.navy }}>Processing...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}