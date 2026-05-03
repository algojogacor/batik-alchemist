'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { Tool, BatikPattern, WaxLine, DyeDrop, Stamp } from '@/lib/types';
import { BATIK_COLORS, getStampPattern } from '@/lib/patterns';

const CW = 500;
const CH = 600;

// Simple fabric texture via canvas pattern
function createFabricTexture(ctx: CanvasRenderingContext2D) {
  const pattern = ctx.createImageData(CW, CH);
  for (let i = 0; i < pattern.data.length; i += 4) {
    const noise = 245 + Math.random() * 10;
    pattern.data[i] = noise;
    pattern.data[i+1] = noise - 2;
    pattern.data[i+2] = noise - 5;
    pattern.data[i+3] = 255;
  }
  return pattern;
}

export default function BatikCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<ImageData | null>(null);
  
  const [tool, setTool] = useState<Tool>('wax');
  const [color, setColor] = useState('#1a237e');
  const [pattern, setPattern] = useState<BatikPattern>('kawung');
  const [brushSize, setBrushSize] = useState(3);
  const [isDrawing, setIsDrawing] = useState(false);
  
  const waxLinesRef = useRef<WaxLine[]>([]);
  const currentLineRef = useRef<{x:number;y:number}[]>([]);
  const dyeDropsRef = useRef<DyeDrop[]>([]);
  const stampsRef = useRef<Stamp[]>([]);
  const historyRef = useRef<ImageData[]>([]);
  
  // Convert hex to rgb
  const hexToRgb = (hex: string) => {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return { r, g, b };
  };
  
  // Initialize fabric
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    fabricRef.current = createFabricTexture(ctx);
    ctx.putImageData(fabricRef.current!, 0, 0);
    historyRef.current = [ctx.getImageData(0, 0, CW, CH)];
  }, []);
  
  // Draw everything
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Base fabric
    ctx.putImageData(fabricRef.current!, 0, 0);
    
    // Draw stamps
    for (const s of stampsRef.current) {
      ctx.fillStyle = color + '15';
      for (let dy = 0; dy < s.pattern.length; dy++) {
        for (let dx = 0; dx < s.pattern[dy].length; dx++) {
          if (s.pattern[dy][dx] === 1) {
            const px = s.x + (dx - s.pattern[0].length/2) * (s.size / s.pattern[0].length);
            const py = s.y + (dy - s.pattern.length/2) * (s.size / s.pattern.length);
            ctx.fillRect(px, py, s.size / s.pattern[0].length + 1, s.size / s.pattern.length + 1);
          }
        }
      }
    }
    
    // Draw wax lines
    for (const line of waxLinesRef.current) {
      if (line.points.length < 2) continue;
      ctx.strokeStyle = line.color + '30';
      ctx.lineWidth = line.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(line.points[0].x, line.points[0].y);
      for (let i = 1; i < line.points.length; i++) {
        ctx.lineTo(line.points[i].x, line.points[i].y);
      }
      ctx.stroke();
    }
    
    // Dye drops — natural spread effect
    for (const d of dyeDropsRef.current) {
      if (d.life <= 0) continue;
      const alpha = Math.min(1, d.life * 2);
      const rgb = hexToRgb(d.color);
      
      // Multiple rings for watercolor effect
      for (let ring = 0; ring < 3; ring++) {
        const r = d.size * (1 - ring * 0.25) * (d.life * 0.8 + 0.2);
        const a = alpha * (0.3 - ring * 0.08);
        ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${a})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(1, r), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    // Current line
    if (isDrawing && currentLineRef.current.length > 1) {
      const pts = currentLineRef.current;
      ctx.strokeStyle = color + '40';
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }
    
  }, [color, brushSize, isDrawing]);
  
  // Game loop for dye spread
  useEffect(() => {
    let anim: number;
    const loop = () => {
      let changed = false;
      for (const d of dyeDropsRef.current) {
        if (d.life > 0) {
          d.life -= 0.003;
          d.size += d.spreadSpeed * 0.3;
          changed = true;
        }
      }
      // Remove dead drops
      dyeDropsRef.current = dyeDropsRef.current.filter(d => d.life > 0 || d.size < 200);
      if (changed) redraw();
      anim = requestAnimationFrame(loop);
    };
    anim = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(anim);
  }, [redraw]);
  
  const getPos = (e: React.MouseEvent | React.TouchEvent): {x:number;y:number} | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CW / rect.width;
    const scaleY = CH / rect.height;
    if ('touches' in e) {
      const t = e.touches[0] || e.changedTouches[0];
      return { x: (t.clientX - rect.left) * scaleX, y: (t.clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };
  
  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    if (!pos) return;
    
    if (tool === 'stamp') {
      stampsRef.current.push({
        x: pos.x, y: pos.y,
        pattern: getStampPattern(pattern),
        size: 120,
      });
      redraw();
      return;
    }
    
    if (tool === 'dye') {
      dyeDropsRef.current.push({
        x: pos.x, y: pos.y,
        color,
        size: 15 + Math.random() * 10,
        spreadSpeed: 0.5 + Math.random() * 1.5,
        life: 1,
      });
      if (dyeDropsRef.current.length > 100) dyeDropsRef.current.shift();
      return;
    }
    
    if (tool === 'wax') {
      setIsDrawing(true);
      currentLineRef.current = [pos];
    }
  };
  
  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const pos = getPos(e);
    if (!pos) return;
    currentLineRef.current.push(pos);
    redraw();
  };
  
  const handleEnd = () => {
    if (isDrawing && currentLineRef.current.length > 1) {
      waxLinesRef.current.push({
        points: [...currentLineRef.current],
        color,
        width: brushSize,
      });
      currentLineRef.current = [];
    }
    setIsDrawing(false);
    // Save history
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      historyRef.current.push(ctx.getImageData(0, 0, CW, CH));
      if (historyRef.current.length > 50) historyRef.current.shift();
    }
  };
  
  const undo = () => {
    if (historyRef.current.length < 2) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && prev) ctx.putImageData(prev, 0, 0);
  };
  
  const save = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `batik-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };
  
  const clear = () => {
    waxLinesRef.current = [];
    dyeDropsRef.current = [];
    stampsRef.current = [];
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.putImageData(fabricRef.current!, 0, 0);
      historyRef.current = [ctx.getImageData(0, 0, CW, CH)];
    }
  };
  
  const tools: { id: Tool; label: string; emoji: string }[] = [
    { id: 'wax', label: 'Wax', emoji: '🕯️' },
    { id: 'dye', label: 'Dye', emoji: '💧' },
    { id: 'stamp', label: 'Stamp', emoji: '🏵️' },
    { id: 'eraser', label: 'Clear', emoji: '🧹' },
  ];
  
  const patterns: BatikPattern[] = ['kawung', 'parang', 'ceplok', 'mega-mendung', 'free'];
  
  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-3xl mx-auto p-4">
      {/* Title */}
      <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-red-600 bg-clip-text text-transparent">
        🎨 Batik Alchemist
      </h1>
      
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-center justify-center p-3 bg-stone-900/80 rounded-xl border border-stone-700">
        {tools.map(t => (
          <button
            key={t.id}
            onClick={() => { setTool(t.id); if (t.id === 'eraser') clear(); }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              tool === t.id && t.id !== 'eraser'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                : t.id === 'eraser'
                ? 'bg-red-900/50 text-red-300 hover:bg-red-800'
                : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
            }`}
          >
            {t.emoji} {t.label}
          </button>
        ))}
        
        <div className="w-px h-6 bg-stone-600 mx-1" />
        
        {/* Color palette */}
        <div className="flex gap-1">
          {BATIK_COLORS.map(c => (
            <button
              key={c.hex}
              onClick={() => setColor(c.hex)}
              className="w-7 h-7 rounded-full border-2 transition-all hover:scale-110"
              style={{
                backgroundColor: c.hex,
                borderColor: color === c.hex ? '#fff' : 'transparent',
                boxShadow: color === c.hex ? `0 0 10px ${c.hex}` : 'none',
              }}
              title={c.name}
            />
          ))}
        </div>
        
        {tool === 'stamp' && (
          <>
            <div className="w-px h-6 bg-stone-600 mx-1" />
            {patterns.map(p => (
              <button
                key={p}
                onClick={() => setPattern(p)}
                className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                  pattern === p ? 'bg-amber-600 text-white' : 'bg-stone-800 text-stone-400 hover:bg-stone-700'
                }`}
              >
                {p}
              </button>
            ))}
          </>
        )}
        
        <div className="w-px h-6 bg-stone-600 mx-1" />
        <button onClick={undo} className="px-3 py-1.5 rounded-lg text-sm bg-stone-800 text-stone-300 hover:bg-stone-700">↩ Undo</button>
        <button onClick={save} className="px-3 py-1.5 rounded-lg text-sm bg-amber-600 text-white hover:bg-amber-500">💾 Save</button>
      </div>
      
      {/* Canvas */}
      <div className="relative rounded-xl overflow-hidden border-4 border-amber-900/50 shadow-2xl shadow-amber-900/20">
        <canvas
          ref={canvasRef}
          width={CW}
          height={CH}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          className="cursor-crosshair touch-none"
          style={{ maxWidth: '90vw', maxHeight: '70vh' }}
        />
      </div>
      
      <p className="text-stone-500 text-xs text-center max-w-md">
        🕯️ Wax = garis resist · 💧 Dye = pewarna menyebar · 🏵️ Stamp = motif batik · Klik/tap canvas untuk mulai
      </p>
    </div>
  );
}
