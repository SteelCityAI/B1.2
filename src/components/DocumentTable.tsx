import React, { useState, useMemo } from 'react';
import { ParsedDocument } from '../types';
import { FileText, Download, Trash2, Search, SortAsc, SortDesc, Calendar, Hash, File as FileSize, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { formatFileSize } from '../utils/docxParser';

// Brand colors
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

interface DocumentTableProps {
  documents: ParsedDocument[];
  onRemoveDocument: (id: string) => void;
  onExportData: () => void;
  onBackToHome: () => void;
}

type SortField = 'filename' | 'parsedAt' | 'wordCount' | 'size';
type SortDirection = 'asc' | 'desc';

export default function DocumentTable({ documents, onRemoveDocument, onExportData, onBackToHome }: DocumentTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('parsedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const filteredAndSortedDocuments = useMemo(() => {
    let filtered = documents.filter(doc =>
      doc.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.content.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      if (sortField === 'parsedAt') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  }, [documents, searchTerm, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? 
      <SortAsc className="w-4 h-4" /> : 
      <SortDesc className="w-4 h-4" />;
  };

  const getStatusIcon = (status: ParsedDocument['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'parsing':
        return <Clock className="w-4 h-4 text-amber-500 animate-pulse" />;
    }
  };

  const totalWordCount = documents
    .filter(doc => doc.status === 'completed')
    .reduce((sum, doc) => sum + doc.wordCount, 0);

  if (documents.length === 0) {
    return (
      <div className="text-center py-16 space-y-6">
        <FileText className="w-20 h-20 mx-auto mb-6" style={{ color: COLORS.slate }} />
        <p className="text-xl" style={{ color: COLORS.slate }}>No documents uploaded yet</p>
        <p className="text-base mt-2" style={{ color: COLORS.slate }}>Upload some DOCX files to get started</p>
        <button
          onClick={onBackToHome}
          className="px-8 py-3 bg-white border rounded-xl transition-all font-medium hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
          style={{ 
            color: COLORS.slate,
            borderColor: '#d1d5db'
          }}
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto">
      {/* Stats and Actions */}
      <div 
        className="rounded-xl shadow-sm border p-8 mb-8"
        style={{ 
          backgroundColor: 'white',
          borderColor: '#e2e8f0' 
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-6 lg:space-y-0">
          <div className="flex items-center space-x-12">
            <div className="text-center">
              <div className="text-3xl font-bold" style={{ color: COLORS.navy }}>{documents.length}</div>
              <div className="text-base" style={{ color: COLORS.slate }}>Documents</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold" style={{ color: COLORS.gold }}>{totalWordCount.toLocaleString()}</div>
              <div className="text-base" style={{ color: COLORS.slate }}>Total Words</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">
                {documents.filter(d => d.status === 'completed').length}
              </div>
              <div className="text-base" style={{ color: COLORS.slate }}>Processed</div>
            </div>
          </div>
          
          <button
            onClick={onExportData}
            disabled={documents.filter(d => d.status === 'completed').length === 0}
            className="flex items-center space-x-3 px-8 py-4 text-white rounded-xl transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
            style={{ backgroundColor: COLORS.navy }}
          >
            <Download className="w-5 h-5" />
            <span>Export Data</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6" style={{ color: COLORS.slate }} />
        <input
          type="text"
          placeholder="Search documents or content..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-14 pr-6 py-4 border rounded-xl focus:outline-none focus:ring-2 focus:border-transparent text-base"
          style={{ 
            borderColor: '#d1d5db',
            focusRingColor: COLORS.gold 
          }}
        />
      </div>

      {/* Table */}
      <div 
        className="rounded-xl shadow-sm border overflow-hidden"
        style={{ 
          backgroundColor: 'white',
          borderColor: '#e2e8f0' 
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead style={{ backgroundColor: COLORS.offWhite, borderBottom: '1px solid #e2e8f0' }}>
              <tr>
                <th className="px-8 py-5 text-left">
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5" style={{ color: COLORS.slate }} />
                    <span className="text-base font-medium" style={{ color: COLORS.slate }}>Status</span>
                  </div>
                </th>
                <th 
                  className="px-8 py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleSort('filename')}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-base font-medium" style={{ color: COLORS.slate }}>Filename</span>
                    {getSortIcon('filename')}
                  </div>
                </th>
                <th 
                  className="px-8 py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleSort('wordCount')}
                >
                  <div className="flex items-center space-x-3">
                    <Hash className="w-5 h-5" style={{ color: COLORS.slate }} />
                    <span className="text-base font-medium" style={{ color: COLORS.slate }}>Word Count</span>
                    {getSortIcon('wordCount')}
                  </div>
                </th>
                <th 
                  className="px-8 py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleSort('size')}
                >
                  <div className="flex items-center space-x-3">
                    <FileSize className="w-5 h-5" style={{ color: COLORS.slate }} />
                    <span className="text-base font-medium" style={{ color: COLORS.slate }}>Size</span>
                    {getSortIcon('size')}
                  </div>
                </th>
                <th 
                  className="px-8 py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleSort('parsedAt')}
                >
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-5 h-5" style={{ color: COLORS.slate }} />
                    <span className="text-base font-medium" style={{ color: COLORS.slate }}>Parsed At</span>
                    {getSortIcon('parsedAt')}
                  </div>
                </th>
                <th className="px-8 py-5 text-left">
                  <span className="text-base font-medium" style={{ color: COLORS.slate }}>Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedDocuments.map((doc) => (
                <tr key={doc.id} className="border-b hover:bg-gray-50 transition-colors" style={{ borderColor: '#f1f5f9' }}>
                  <td className="px-8 py-5">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(doc.status)}
                      <span className="text-base capitalize" style={{ color: COLORS.slate }}>
                        {doc.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex flex-col">
                      <span className="font-medium truncate max-w-xs" style={{ color: COLORS.navy }}>
                        {doc.filename}
                      </span>
                      {doc.error && (
                        <span className="text-sm text-red-500 mt-1">
                          {doc.error}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-5 text-base" style={{ color: COLORS.slate }}>
                    {doc.status === 'completed' ? doc.wordCount.toLocaleString() : '-'}
                  </td>
                  <td className="px-8 py-5 text-base" style={{ color: COLORS.slate }}>
                    {formatFileSize(doc.size)}
                  </td>
                  <td className="px-8 py-5 text-base" style={{ color: COLORS.slate }}>
                    {new Date(doc.parsedAt).toLocaleDateString()} {new Date(doc.parsedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-8 py-5">
                    <button
                      onClick={() => onRemoveDocument(doc.id)}
                      className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                      title="Remove document"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredAndSortedDocuments.length === 0 && searchTerm && (
          <div className="text-center py-12">
            <p className="text-lg" style={{ color: COLORS.slate }}>No documents match your search</p>
          </div>
        )}
      </div>
    </div>
  );
}