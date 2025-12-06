// Interactive Drawing Canvas Overlay
import React, { useRef, useState, useCallback, useEffect } from 'react';
import { DrawingTool, DrawingStyle } from './DrawingToolbar';

export interface DrawingElement {
  id: string;
  type: DrawingTool;
  geometry: any;
  measurements: any;
  position: { x: number; y: number };
  style: DrawingStyle;
  label?: string;
  category?: string;
  materialType?: string;
  notes?: string;
  isSelected?: boolean;
  isTemporary?: boolean; // For elements being drawn
}

interface InteractiveDrawingCanvasProps {
  activeTool: DrawingTool;
  style: DrawingStyle;
  zoom: number;
  isEnabled: boolean;
  elements: DrawingElement[];
  onElementsChange: (elements: DrawingElement[]) => void;
  onElementSelect: (element: DrawingElement | null) => void;
  selectedElement: DrawingElement | null;
  planDimensions: { width: number; height: number };
}

export const InteractiveDrawingCanvas: React.FC<InteractiveDrawingCanvasProps> = ({
  activeTool,
  style,
  zoom,
  isEnabled,
  elements,
  onElementsChange,
  onElementSelect,
  selectedElement,
  planDimensions
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [currentPoint, setCurrentPoint] = useState<{ x: number; y: number } | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);

  // Convert screen coordinates to plan coordinates
  const screenToPlan = useCallback((screenX: number, screenY: number) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    
    const rect = canvasRef.current.getBoundingClientRect();
    const relativeX = screenX - rect.left;
    const relativeY = screenY - rect.top;
    
    return {
      x: relativeX / (zoom / 100),
      y: relativeY / (zoom / 100)
    };
  }, [zoom]);

  // Convert plan coordinates to screen coordinates
  const planToScreen = useCallback((planX: number, planY: number) => {
    return {
      x: planX * (zoom / 100),
      y: planY * (zoom / 100)
    };
  }, [zoom]);

  // Generate unique ID for new elements
  const generateId = () => `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Handle mouse down - start drawing or selection
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!isEnabled) return;
    
    e.preventDefault();
    const planCoords = screenToPlan(e.clientX, e.clientY);
    
    if (activeTool === 'select') {
      // Check if clicking on existing element
      const clickedElement = elements.find(el => isPointInElement(planCoords, el));
      
      if (clickedElement) {
        onElementSelect(clickedElement);
        // Start dragging
        setDragOffset({
          x: planCoords.x - clickedElement.position.x,
          y: planCoords.y - clickedElement.position.y
        });
        setIsDrawing(true);
      } else {
        onElementSelect(null);
      }
    } else {
      // Start drawing new element
      setStartPoint(planCoords);
      setCurrentPoint(planCoords);
      setIsDrawing(true);
      onElementSelect(null);
    }
  }, [activeTool, isEnabled, elements, onElementSelect, screenToPlan]);

  // Handle mouse move - update drawing or drag
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isEnabled || !isDrawing) return;
    
    const planCoords = screenToPlan(e.clientX, e.clientY);
    
    if (activeTool === 'select' && selectedElement && dragOffset) {
      // Drag selected element
      const newPosition = {
        x: planCoords.x - dragOffset.x,
        y: planCoords.y - dragOffset.y
      };
      
      const updatedElements = elements.map(el => 
        el.id === selectedElement.id 
          ? { ...el, position: newPosition }
          : el
      );
      onElementsChange(updatedElements);
    } else if (startPoint) {
      // Update current drawing
      setCurrentPoint(planCoords);
    }
  }, [activeTool, isEnabled, isDrawing, selectedElement, dragOffset, elements, onElementsChange, startPoint, screenToPlan]);

  // Handle mouse up - finish drawing or dragging
  const handleMouseUp = useCallback(() => {
    if (!isEnabled || !isDrawing) return;
    
    if (activeTool !== 'select' && startPoint && currentPoint) {
      // Finish drawing new element
      const newElement = createElementFromPoints(startPoint, currentPoint, activeTool, style);
      if (newElement) {
        onElementsChange([...elements, newElement]);
      }
    }
    
    setIsDrawing(false);
    setStartPoint(null);
    setCurrentPoint(null);
    setDragOffset(null);
  }, [activeTool, isEnabled, isDrawing, startPoint, currentPoint, style, elements, onElementsChange]);

  // Create element from drawing points
  const createElementFromPoints = (
    start: { x: number; y: number },
    end: { x: number; y: number },
    tool: DrawingTool,
    elementStyle: DrawingStyle
  ): DrawingElement | null => {
    const id = generateId();
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    const position = {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y)
    };

    // Minimum size check
    if (width < 5 || height < 5) return null;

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
            width: Math.round(width), 
            height: Math.round(height), 
            area: Math.round(width * height),
            unit: 'ft'
          },
          position,
          style: elementStyle,
          label: `${tool.charAt(0).toUpperCase() + tool.slice(1)} ${width.toFixed(0)}x${height.toFixed(0)}`
        };
        
      case 'line':
        const length = Math.sqrt(Math.pow(width, 2) + Math.pow(height, 2));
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
          measurements: { length: Math.round(length), unit: 'ft' },
          position,
          style: elementStyle,
          label: `Line ${length.toFixed(0)}ft`
        };
        
      case 'circle':
        const radius = Math.min(width, height) / 2;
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
            radius: Math.round(radius), 
            area: Math.round(Math.PI * radius * radius),
            unit: 'ft'
          },
          position,
          style: elementStyle,
          label: `Circle r=${radius.toFixed(0)}ft`
        };
        
      default:
        return null;
    }
  };

  // Check if point is inside element bounds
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
        
      case 'circle':
        const dx = point.x - (position.x + geometry.x);
        const dy = point.y - (position.y + geometry.y);
        return Math.sqrt(dx * dx + dy * dy) <= geometry.radius;
        
      case 'line':
        // Simplified line hit detection - check if point is near line
        const lineLength = Math.sqrt(Math.pow(geometry.x2 - geometry.x1, 2) + Math.pow(geometry.y2 - geometry.y1, 2));
        const distance = Math.abs(
          (geometry.y2 - geometry.y1) * (point.x - position.x - geometry.x1) -
          (geometry.x2 - geometry.x1) * (point.y - position.y - geometry.y1)
        ) / lineLength;
        return distance <= 5; // 5px tolerance
        
      default:
        return false;
    }
  };

  // Render element as SVG
  const renderElement = (element: DrawingElement, isTemp = false) => {
    const { geometry, position, style: elemStyle, isSelected } = element;
    const screenPos = planToScreen(position.x, position.y);
    const opacity = isTemp ? 0.5 : (elemStyle.opacity || 1);
    
    const strokeColor = isSelected ? '#ff6b6b' : elemStyle.strokeColor;
    const strokeWidth = (elemStyle.strokeWidth || 2) * (zoom / 100);
    
    switch (geometry.type) {
      case 'rectangle':
        return (
          <rect
            key={element.id}
            x={screenPos.x}
            y={screenPos.y}
            width={geometry.width * (zoom / 100)}
            height={geometry.height * (zoom / 100)}
            fill={elemStyle.fillColor === 'transparent' ? 'none' : elemStyle.fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            className={isSelected ? 'filter drop-shadow-lg' : ''}
          />
        );
        
      case 'circle':
        return (
          <circle
            key={element.id}
            cx={screenPos.x + geometry.x * (zoom / 100)}
            cy={screenPos.y + geometry.y * (zoom / 100)}
            r={geometry.radius * (zoom / 100)}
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
            x1={screenPos.x + geometry.x1 * (zoom / 100)}
            y1={screenPos.y + geometry.y1 * (zoom / 100)}
            x2={screenPos.x + geometry.x2 * (zoom / 100)}
            y2={screenPos.y + geometry.y2 * (zoom / 100)}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            className={isSelected ? 'filter drop-shadow-lg' : ''}
          />
        );
        
      default:
        return null;
    }
  };

  // Render temporary element while drawing
  const renderTempElement = () => {
    if (!isDrawing || !startPoint || !currentPoint || activeTool === 'select') return null;
    
    const tempElement = createElementFromPoints(startPoint, currentPoint, activeTool, style);
    if (!tempElement) return null;
    
    return renderElement({ ...tempElement, isTemporary: true }, true);
  };

  return (
    <div
      ref={canvasRef}
      className={`absolute inset-0 ${isEnabled ? 'z-10' : 'z-0 pointer-events-none'}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ cursor: isEnabled ? (activeTool === 'select' ? 'default' : 'crosshair') : 'default' }}
    >
      <svg
        width="100%"
        height="100%"
        className="absolute inset-0"
        style={{ pointerEvents: 'none' }}
      >
        {/* Render all elements */}
        {elements.map(element => renderElement(element))}
        
        {/* Render temporary element */}
        {renderTempElement()}
        
        {/* Selection handles for selected element */}
        {selectedElement && selectedElement.geometry && (
          <g>
            {/* Selection outline */}
            <rect
              x={planToScreen(selectedElement.position.x, selectedElement.position.y).x - 2}
              y={planToScreen(selectedElement.position.x, selectedElement.position.y).y - 2}
              width={(selectedElement.geometry.width || 50) * (zoom / 100) + 4}
              height={(selectedElement.geometry.height || 50) * (zoom / 100) + 4}
              fill="none"
              stroke="#ff6b6b"
              strokeWidth="2"
              strokeDasharray="5,5"
            />
            
            {/* Resize handles */}
            {[
              { x: 0, y: 0 }, // top-left
              { x: 1, y: 0 }, // top-right
              { x: 0, y: 1 }, // bottom-left
              { x: 1, y: 1 }, // bottom-right
            ].map((handle, index) => {
              const handleX = planToScreen(selectedElement.position.x, selectedElement.position.y).x + 
                           handle.x * (selectedElement.geometry.width || 50) * (zoom / 100);
              const handleY = planToScreen(selectedElement.position.x, selectedElement.position.y).y + 
                           handle.y * (selectedElement.geometry.height || 50) * (zoom / 100);
              
              return (
                <rect
                  key={index}
                  x={handleX - 4}
                  y={handleY - 4}
                  width="8"
                  height="8"
                  fill="#ff6b6b"
                  stroke="#fff"
                  strokeWidth="1"
                  className="cursor-nw-resize"
                />
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
};
