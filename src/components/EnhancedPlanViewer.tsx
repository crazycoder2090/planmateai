// Enhanced PlanViewer
import React, { useState, useRef } from 'react';
import { Plan } from '@/contexts/ProjectContext';
import { FileText, Download, ZoomIn, ZoomOut } from 'lucide-react';

interface EnhancedPlanViewerProps {
  plan: Plan;
  zoom: number;
  onZoomChange?: (zoom: number) => void;
}

export const EnhancedPlanViewer: React.FC<EnhancedPlanViewerProps> = ({
  plan,
  zoom,
  onZoomChange
}) => {
  // Simple state for plan viewing
  const [planDimensions, setPlanDimensions] = useState({ width: 800, height: 600 });

  // Content refs
  const pdfRef = useRef<HTMLIFrameElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);



  const isPDF = plan.file_type === 'application/pdf';
  const isImage = plan.file_type?.startsWith('image/');

  if (!isPDF && !isImage) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-100">
        <FileText className="w-16 h-16 text-slate-400 mb-4" />
        <h3 className="text-lg font-medium text-slate-700 mb-2">Unsupported file type</h3>
        <p className="text-slate-500 mb-4 text-center max-w-md">
          Drawing tools are only available for PDF and image files.
        </p>
        <a
          href={plan.url}
          download={plan.name}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Download className="w-4 h-4" />
          Download {plan.name}
        </a>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-slate-100 relative flex flex-col">
      {/* Plan Content */}
      <div className="flex-1 relative overflow-hidden">
        {isPDF ? (
          <div className="w-full h-full relative">
            <iframe
              ref={pdfRef}
              src={`${plan.url}#zoom=${zoom}&toolbar=1&navpanes=1&view=FitH`}
              className="w-full h-full border-0"
              title={plan.name}
            />
            

          </div>
        ) : (
          <div className="w-full h-full relative">
            <img
              ref={imageRef}
              src={plan.url}
              alt={plan.name}
              className="max-w-none object-contain"
              style={{ 
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'center center'
              }}
              onLoad={(e) => {
                const img = e.target as HTMLImageElement;
                setPlanDimensions({
                  width: img.naturalWidth,
                  height: img.naturalHeight
                });
              }}
            />
            

          </div>
        )}

        {/* Zoom Controls */}
        {onZoomChange && (
          <div className="absolute bottom-4 right-4 bg-white rounded-lg shadow-lg p-2 flex items-center gap-2 z-10">
            <button
              onClick={() => onZoomChange(Math.max(25, zoom - 25))}
              className="p-2 hover:bg-slate-100 rounded transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium w-16 text-center">{zoom}%</span>
            <button
              onClick={() => onZoomChange(Math.min(200, zoom + 25))}
              className="p-2 hover:bg-slate-100 rounded transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>


    </div>
  );
};
