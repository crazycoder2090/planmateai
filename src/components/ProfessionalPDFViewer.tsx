// Professional PDF Takeoff Viewer - Handles coordinate anchoring like Togal AI
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { DrawingTool, DrawingStyle } from './DrawingToolbar';
import { DrawingElement } from './DocumentAnchoredCanvas';

interface ProfessionalPDFViewerProps {
  planUrl: string;
  planName: string;
  zoom: number;
  activeTool: DrawingTool;
  style: DrawingStyle;
  isDrawingMode: boolean;
  elements: DrawingElement[];
  onElementsChange: (elements: DrawingElement[]) => void;
  onElementSelect: (element: DrawingElement | null) => void;
  selectedElement: DrawingElement | null;
}

export const ProfessionalPDFViewer: React.FC<ProfessionalPDFViewerProps> = ({
  planUrl,
  planName,
  zoom,
  activeTool,
  style,
  isDrawingMode,
  elements,
  onElementsChange,
  onElementSelect,
  selectedElement
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [currentPoint, setCurrentPoint] = useState<{ x: number; y: number } | null>(null);
  const [containerBounds, setContainerBounds] = useState<DOMRect | null>(null);
  const [pdfScale, setPdfScale] = useState(1);

  // Update container bounds and PDF scale
  const updateBounds = useCallback(() => {
    if (containerRef.current) {
      const bounds = containerRef.current.getBoundingClientRect();
      setContainerBounds(bounds);
      
      // Estimate PDF scale based on zoom
      // This is approximate since we can't access iframe content directly
      setPdfScale(zoom / 100);
    }
  }, [zoom]);

  useEffect(() => {
    updateBounds();
    
    const handleResize = () => updateBounds();
    const handleScroll = () => updateBounds();
    
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    
    // Set up intersection observer to track when PDF moves
    if (containerRef.current) {
      const observer = new IntersectionObserver(updateBounds);
      observer.observe(containerRef.current);
      
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('scroll', handleScroll, true);
        observer.disconnect();
      };
    }
    
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [updateBounds]);

  // Convert screen coordinates to normalized PDF coordinates (0-1)
  const screenToPDF = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    if (!containerBounds) return { x: 0, y: 0 };
    
    const relativeX = (clientX - containerBounds.left) / containerBounds.width;
    const relativeY = (clientY - containerBounds.top) / containerBounds.height;
    
    return {
      x: Math.max(0, Math.min(1, relativeX)),
      y: Math.max(0, Math.min(1, relativeY))
    };
  }, [containerBounds]);

  // Convert normalized PDF coordinates to screen coordinates
  const pdfToScreen = useCallback((pdfX: number, pdfY: number): { x: number; y: number } => {
    if (!containerBounds || !overlayRef.current) return { x: 0, y: 0 };
    
    const overlayBounds = overlayRef.current.getBoundingClientRect();
    
    return {
      x: pdfX * overlayBounds.width,
      y: pdfY * overlayBounds.height
    };
  }, [containerBounds]);

  // Generate unique ID
  const generateId = () => `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Handle mouse down
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!isDrawingMode) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    const pdfCoords = screenToPDF(e.clientX, e.clientY);
    
    if (activeTool === 'select') {
      const clickedElement = elements.find(el => isPointInElement(pdfCoords, el));
      if (clickedElement) {
        onElementSelect(clickedElement);
      } else {
        onElementSelect(null);
      }
    } else {
      setStartPoint(pdfCoords);
      setCurrentPoint(pdfCoords);
      setIsDrawing(true);
      onElementSelect(null);
    }
  }, [isDrawingMode, activeTool, elements, onElementSelect, screenToPDF]);

  // Handle mouse move
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDrawingMode || !isDrawing || activeTool === 'select') return;
    
    const pdfCoords = screenToPDF(e.clientX, e.clientY);
    setCurrentPoint(pdfCoords);
  }, [isDrawingMode, isDrawing, activeTool, screenToPDF]);

  // Handle mouse up
  const handleMouseUp = useCallback(() => {
    if (!isDrawingMode || !isDrawing || activeTool === 'select') return;
    
    if (startPoint && currentPoint) {
      const newElement = createElementFromPoints(startPoint, currentPoint, activeTool, style);
      if (newElement) {
        onElementsChange([...elements, newElement]);
      }
    }
    
    setIsDrawing(false);
    setStartPoint(null);
    setCurrentPoint(null);
  }, [isDrawingMode, isDrawing, activeTool, startPoint, currentPoint, style, elements, onElementsChange]);

  // Create element from points
  const createElementFromPoints = (
    start: { x: number; y: number },
    end: { x: number; y: number },
    tool: DrawingTool,
    elementStyle: DrawingStyle
  ): DrawingElement | null => {
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    
    if (width < 0.01 || height < 0.01) return null;
    
    const position = {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y)
    };

    // Convert to real-world measurements (assuming 8.5x11 page ≈ 800x1000 units)
    const realWidth = width * 800;
    const realHeight = height * 1000;

    const id = generateId();

    switch (tool) {
      case 'rectangle':
      case 'wall':
      case 'door':
      case 'window':
      case 'room':
        return {
          id,
          type: tool,
          geometry: { type: 'rectangle', x: 0, y: 0, width, height },
          measurements: { 
            width: Math.round(realWidth), 
            height: Math.round(realHeight), 
            area: Math.round(realWidth * realHeight),
            unit: 'ft'
          },
          position,
          style: elementStyle,
          label: `${tool.charAt(0).toUpperCase() + tool.slice(1)} ${realWidth.toFixed(0)}×${realHeight.toFixed(0)}`
        };
        
      case 'line':
        const length = Math.sqrt(width * width + height * height);
        const realLength = length * 800;
        return {
          id,
          type: tool,
          geometry: { 
            type: 'line', 
            x1: 0, 
            y1: 0, 
            x2: end.x - position.x, 
            y2: end.y - position.y 
          },
          measurements: { length: Math.round(realLength), unit: 'ft' },
          position,
          style: elementStyle,
          label: `Line ${realLength.toFixed(0)}ft`
        };
        
      case 'circle':
        const radius = Math.min(width, height) / 2;
        const realRadius = radius * 800;
        return {
          id,
          type: tool,
          geometry: { 
            type: 'circle', 
            x: width / 2, 
            y: height / 2, 
            radius 
          },
          measurements: { 
            radius: Math.round(realRadius), 
            area: Math.round(Math.PI * realRadius * realRadius),
            unit: 'ft'
          },
          position,
          style: elementStyle,
          label: `Circle r=${realRadius.toFixed(0)}ft`
        };
        
      default:
        return null;
    }
  };

  // Check if point is in element
  const isPointInElement = (point: { x: number; y: number }, element: DrawingElement): boolean => {
    const { geometry, position } = element;
    
    switch (geometry.type) {
      case 'rectangle':
        return (
          point.x >= position.x &&
          point.x <= position.x + geometry.width &&
          point.y >= position.y &&
          point.y <= position.y + geometry.height
        );
      default:
        return false;
    }
  };

  // Render element
  const renderElement = (element: DrawingElement, isTemp = false) => {
    const { geometry, position, style: elemStyle, isSelected } = element;
    const screenPos = pdfToScreen(position.x, position.y);
    const opacity = isTemp ? 0.5 : (elemStyle.opacity || 1);
    
    if (!overlayRef.current) return null;
    
    const overlayBounds = overlayRef.current.getBoundingClientRect();
    const scaleX = overlayBounds.width;
    const scaleY = overlayBounds.height;
    
    const strokeColor = isSelected ? '#ff6b6b' : elemStyle.strokeColor;
    const strokeWidth = (elemStyle.strokeWidth || 2);
    
    switch (geometry.type) {
      case 'rectangle':
        return (
          <rect
            key={element.id}
            x={screenPos.x}
            y={screenPos.y}
            width={geometry.width * scaleX}
            height={geometry.height * scaleY}
            fill={elemStyle.fillColor === 'transparent' ? 'none' : elemStyle.fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            className={isSelected ? 'filter drop-shadow-lg' : ''}
          />
        );
        
      case 'line':
        return (
          <line
            key={element.id}
            x1={screenPos.x + geometry.x1 * scaleX}
            y1={screenPos.y + geometry.y1 * scaleY}
            x2={screenPos.x + geometry.x2 * scaleX}
            y2={screenPos.y + geometry.y2 * scaleY}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
          />
        );
        
      case 'circle':
        return (
          <circle
            key={element.id}
            cx={screenPos.x + geometry.x * scaleX}
            cy={screenPos.y + geometry.y * scaleY}
            r={geometry.radius * Math.min(scaleX, scaleY)}
            fill={elemStyle.fillColor === 'transparent' ? 'none' : elemStyle.fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
          />
        );
        
      default:
        return null;
    }
  };

  // Render temporary element
  const renderTempElement = () => {
    if (!isDrawing || !startPoint || !currentPoint || activeTool === 'select') return null;
    
    const tempElement = createElementFromPoints(startPoint, currentPoint, activeTool, style);
    if (!tempElement) return null;
    
    return renderElement({ ...tempElement, isTemporary: true }, true);
  };

  return (
    <div ref={containerRef} className="w-full h-full relative">
      {/* PDF Iframe */}
      <iframe
        ref={iframeRef}
        src={`${planUrl}#zoom=${zoom}&toolbar=1&view=FitH`}
        className="w-full h-full border-0"
        title={planName}
      />
      
      {/* Drawing Overlay */}
      {isDrawingMode && (
        <div
          ref={overlayRef}
          className="absolute inset-0 z-10"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ 
            cursor: activeTool === 'select' ? 'default' : 'crosshair',
            background: 'transparent'
          }}
        >
          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            className="absolute inset-0"
            style={{ pointerEvents: 'none' }}
          >
            {/* Render all elements */}
            {elements.map(element => renderElement(element))}
            
            {/* Render temporary element */}
            {renderTempElement()}
            
            {/* Selection indicators */}
            {selectedElement && (
              <g>
                {(() => {
                  const screenPos = pdfToScreen(selectedElement.position.x, selectedElement.position.y);
                  const overlayBounds = overlayRef.current?.getBoundingClientRect();
                  
                  if (!overlayBounds) return null;
                  
                  const scaleX = overlayBounds.width;
                  const scaleY = overlayBounds.height;
                  
                  return (
                    <rect
                      x={screenPos.x - 2}
                      y={screenPos.y - 2}
                      width={(selectedElement.geometry.width * scaleX) + 4}
                      height={(selectedElement.geometry.height * scaleY) + 4}
                      fill="none"
                      stroke="#ff6b6b"
                      strokeWidth="2"
                      strokeDasharray="5,5"
                    />
                  );
                })()}
              </g>
            )}
          </svg>
        </div>
      )}
      
      {/* Coordinate indicator for debugging */}
      {isDrawingMode && currentPoint && (
        <div 
          className="absolute z-20 bg-black text-white text-xs px-2 py-1 rounded pointer-events-none"
          style={{
            left: `${currentPoint.x * 100}%`,
            top: `${currentPoint.y * 100}%`,
            transform: 'translate(-50%, -100%)'
          }}
        >
          {(currentPoint.x * 100).toFixed(1)}%, {(currentPoint.y * 100).toFixed(1)}%
        </div>
      )}
    </div>
  );
};
