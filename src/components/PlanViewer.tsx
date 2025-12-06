import { useRef, useEffect, useState } from "react";
import { Plan } from "@/contexts/ProjectContext";
import { FileText, Download, ZoomIn, ZoomOut } from "lucide-react";

interface PlanViewerProps {
  plan: Plan;
  zoom: number;
}

export const PlanViewer = ({ plan, zoom }: PlanViewerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [loadError, setLoadError] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - panOffset.x,
      y: e.clientY - panOffset.y
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleImageError = () => {
    setLoadError(true);
  };

  const isPDF = plan.file_type === 'application/pdf';
  const isImage = plan.file_type?.startsWith('image/');

  // Reset error state when plan changes
  useEffect(() => {
    setLoadError(false);
  }, [plan.id]);

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-100">
        <FileText className="w-16 h-16 text-slate-400 mb-4" />
        <h3 className="text-lg font-medium text-slate-700 mb-2">Unable to display file</h3>
        <p className="text-slate-500 mb-4 text-center max-w-md">
          There was an error loading this plan. You can try downloading it instead.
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

  if (isPDF) {
    return (
      <div className="w-full h-full bg-slate-100 relative">
        {/* Try iframe first, with better error handling */}
        <iframe
          src={`${plan.url}#zoom=${zoom}&toolbar=1&navpanes=1&view=FitH`}
          className="w-full h-full border-0"
          title={plan.name}
          onError={handleImageError}
        />
        
        {/* PDF overlay for detected elements */}
        {plan.detectedElements && plan.detectedElements.length > 0 && (
          <div className="absolute inset-0 pointer-events-none">
            {plan.detectedElements.map((element) => (
              <div
                key={element.id}
                className="absolute border-2 border-green-500 bg-green-500 bg-opacity-20 rounded pointer-events-auto cursor-pointer hover:bg-opacity-30 transition-opacity"
                style={{
                  left: `${element.position.x}px`,
                  top: `${element.position.y}px`,
                  width: `${element.measurements.width || 50}px`,
                  height: `${element.measurements.height || 50}px`
                }}
                title={`${element.element_type}: ${JSON.stringify(element.measurements)}`}
              >
                <div className="absolute -top-6 left-0 bg-green-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  {element.element_type} ({element.confidence}%)
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* Enhanced PDF controls overlay */}
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-2 flex items-center gap-2">
          <a
            href={plan.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 hover:bg-slate-100 rounded transition-colors text-blue-600 hover:text-blue-800"
            title="Open PDF in new tab (recommended if viewer fails)"
          >
            <ZoomIn className="w-4 h-4" />
          </a>
          <a
            href={plan.url}
            download={plan.name}
            className="p-2 hover:bg-slate-100 rounded transition-colors text-green-600 hover:text-green-800"
            title="Download PDF"
          >
            <Download className="w-4 h-4" />
          </a>
        </div>
        
        {/* Browser compatibility notice */}
        <div className="absolute bottom-4 left-4 bg-blue-50 border border-blue-200 rounded-lg p-3 max-w-md">
          <p className="text-sm text-blue-800">
            <strong>Having trouble viewing?</strong> Click the "Open in new tab" button above for better PDF viewing.
          </p>
        </div>
      </div>
    );
  }

  if (isImage) {
    return (
      <div 
        ref={containerRef}
        className="w-full h-full overflow-hidden bg-slate-100 cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="relative"
          style={{
            transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom / 100})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out'
          }}
        >
          <img
            src={plan.url}
            alt={plan.name}
            className="max-w-none"
            style={{ 
              minWidth: '800px',
              minHeight: '600px',
              objectFit: 'contain'
            }}
            draggable={false}
            onError={handleImageError}
          />
          
          {/* Image detection overlays */}
          {plan.detectedElements && plan.detectedElements.map((element) => (
            <div
              key={element.id}
              className="absolute border-2 border-green-500 bg-green-500 bg-opacity-20 rounded cursor-pointer hover:bg-opacity-30 transition-opacity"
              style={{
                left: `${element.position.x}px`,
                top: `${element.position.y}px`,
                width: `${element.measurements.width || 50}px`,
                height: `${element.measurements.height || 50}px`
              }}
              title={`${element.element_type}: ${JSON.stringify(element.measurements)}`}
            >
              <div className="absolute -top-6 left-0 bg-green-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                {element.element_type} ({element.confidence}%)
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Fallback for unsupported file types
  return (
    <div className="flex flex-col items-center justify-center h-full bg-slate-100">
      <FileText className="w-16 h-16 text-slate-400 mb-4" />
      <h3 className="text-lg font-medium text-slate-700 mb-2">Unsupported file type</h3>
      <p className="text-slate-500 mb-4 text-center max-w-md">
        This file type ({plan.file_type}) cannot be displayed in the viewer.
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
};
