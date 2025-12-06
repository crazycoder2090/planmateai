// Debug component to check PDF URL generation and accessibility
// Add this temporarily to your Canvas.tsx to debug the issue

import React, { useState, useEffect } from 'react';
import { useProject } from '@/contexts/ProjectContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const PDFDebugger = () => {
  const { currentProject, selectedPlan } = useProject();
  const [testResults, setTestResults] = useState<any[]>([]);

  const testURL = async (url: string, description: string) => {
    try {
      const response = await fetch(url);
      return {
        url,
        description,
        status: response.status,
        contentType: response.headers.get('content-type'),
        accessible: response.ok,
        error: null
      };
    } catch (error) {
      return {
        url,
        description,
        status: null,
        contentType: null,
        accessible: false,
        error: error.message
      };
    }
  };

  const runTests = async () => {
    const tests = [];
    
    // Test backend health
    tests.push(await testURL('http://localhost:3001/health', 'Backend Health'));
    
    // Test file serving config
    tests.push(await testURL('http://localhost:3001/test-file-serving', 'File Serving Config'));
    
    // Test selected plan URL if available
    if (selectedPlan) {
      tests.push(await testURL(selectedPlan.url, `Selected Plan: ${selectedPlan.name}`));
      tests.push(await testURL(selectedPlan.fileUrl, `Selected Plan (fileUrl): ${selectedPlan.name}`));
    }
    
    // Test some known PDF files
    const knownFiles = [
      '0da965f1-b9fb-4490-a606-661879058d43-1749839281621.pdf',
      '18d91f87-203e-46e3-827f-f3272cf54a55-1749841141735.pdf'
    ];
    
    for (const filename of knownFiles) {
      tests.push(await testURL(
        `http://localhost:3001/uploads/plans/${filename}`, 
        `Direct Static File: ${filename.substring(0, 20)}...`
      ));
    }
    
    setTestResults(tests);
  };

  useEffect(() => {
    runTests();
  }, [selectedPlan]);

  return (
    <Card className="w-full max-w-4xl mx-auto my-4">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-blue-600">
          🔍 PDF URL Debug Panel
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Project Info */}
          <div className="bg-gray-50 p-3 rounded">
            <h3 className="font-medium mb-2">Current State:</h3>
            <p><strong>Project:</strong> {currentProject?.name || 'None'}</p>
            <p><strong>Selected Plan:</strong> {selectedPlan?.name || 'None'}</p>
            {selectedPlan && (
              <div className="mt-2 space-y-1 text-sm">
                <p><strong>URL:</strong> <code className="bg-white px-1 rounded">{selectedPlan.url}</code></p>
                <p><strong>File URL:</strong> <code className="bg-white px-1 rounded">{selectedPlan.fileUrl}</code></p>
                <p><strong>File Type:</strong> {selectedPlan.file_type}</p>
              </div>
            )}
          </div>

          {/* Test Results */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium">URL Accessibility Tests:</h3>
              <Button onClick={runTests} size="sm" variant="outline">
                🔄 Retest
              </Button>
            </div>
            
            <div className="space-y-2">
              {testResults.map((result, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded border-l-4 ${
                    result.accessible 
                      ? 'border-green-500 bg-green-50' 
                      : 'border-red-500 bg-red-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{result.description}</span>
                    <span className={`px-2 py-1 rounded text-sm ${
                      result.accessible 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {result.accessible ? '✅ OK' : '❌ Failed'}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    <p><strong>URL:</strong> <code className="bg-white px-1 rounded">{result.url}</code></p>
                    {result.status && <p><strong>Status:</strong> {result.status}</p>}
                    {result.contentType && <p><strong>Content-Type:</strong> {result.contentType}</p>}
                    {result.error && <p className="text-red-600"><strong>Error:</strong> {result.error}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Manual Test Links */}
          <div className="bg-blue-50 p-3 rounded">
            <h3 className="font-medium mb-2">Manual Tests:</h3>
            <div className="space-y-1 text-sm">
              <p>
                <strong>1. Direct Backend Access:</strong>{' '}
                <a 
                  href="http://localhost:3001/health" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 underline"
                >
                  Open Backend Health Check
                </a>
              </p>
              <p>
                <strong>2. File Serving Test:</strong>{' '}
                <a 
                  href="http://localhost:3001/test-file-serving" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 underline"
                >
                  Open File Serving Config
                </a>
              </p>
              {selectedPlan && (
                <p>
                  <strong>3. Selected PDF:</strong>{' '}
                  <a 
                    href={selectedPlan.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 underline"
                  >
                    Open Current PDF in New Tab
                  </a>
                </p>
              )}
            </div>
          </div>

          {/* Browser Console Instructions */}
          <div className="bg-yellow-50 p-3 rounded">
            <h3 className="font-medium mb-2">🔧 Debug Steps:</h3>
            <ol className="text-sm space-y-1 list-decimal list-inside">
              <li>Open Browser DevTools (F12)</li>
              <li>Go to Console tab - look for iframe errors</li>
              <li>Go to Network tab - reload and check failed requests</li>
              <li>Try clicking "Open Current PDF in New Tab" above</li>
              <li>If PDF opens in new tab but not iframe, it's an iframe issue</li>
            </ol>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// HOW TO USE:
// 1. Add this component to your Canvas.tsx temporarily:
//    import { PDFDebugger } from './PDFDebugger';
// 
// 2. Add <PDFDebugger /> above your PlanViewer in the Canvas component:
//    {selectedPlan ? (
//      <div className="flex-1 relative overflow-hidden">
//        <PDFDebugger />
//        <PlanViewer plan={selectedPlan} zoom={zoom} />
//      </div>
//    ) : (
//      // ... rest of your code
//    )}
//
// 3. After debugging, remove the PDFDebugger component
