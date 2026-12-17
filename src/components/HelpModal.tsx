import React from 'react';
import { X, MousePointer, Move, RefreshCw, Zap, Anchor, Layers } from 'lucide-react';
import { CADLogo } from './CADLogo';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      id="help-modal-overlay"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div
        id="help-modal-content"
        className="bg-[#FFFFFF] border border-[#CCD1D6] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden text-[#1E1E1E]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#F1F3F5] border-b border-[#E2E5E8]">
          <div className="flex items-center gap-2">
            <CADLogo size="sm" />
            <span className="font-bold text-xs text-gray-700 tracking-tight ml-2">CAD Guide & Shortcuts</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-200 text-gray-500 hover:text-gray-900 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Guide Content */}
        <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          {/* Section 1: Mechanical Controls */}
          <div>
            <h4 className="font-bold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <Anchor className="w-4 h-4 text-blue-600" /> Manual Crank & Motor Drive
            </h4>
            <div className="space-y-1 text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-xl border border-gray-200">
              <p>• <strong>Manual Crank Knob:</strong> Click and drag the circular knob at the tip of any gear's crank arm to rotate the gear manually. Rotation propagates dynamically through the entire connected gear train!</p>
              <p>• <strong>Motor Driver:</strong> Toggle "Active Driver" in the Inspector to let the motor run automatically at your chosen RPM.</p>
            </div>
          </div>

          {/* Section 2: Tangent Snapping */}
          <div>
            <h4 className="font-bold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4 text-emerald-600" /> Tangent Snap-to-Mesh
            </h4>
            <div className="space-y-1 text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-xl border border-gray-200">
              <p>• Drag any gear close to another gear. The engine will detect proximity and <strong>automatically snap the gear to exact tangent pitch contact (r₁ + r₂)</strong> with optimal tooth interlocking phase.</p>
            </div>
          </div>

          {/* Section 3: Navigation & Shortcuts */}
          <div>
            <h4 className="font-bold text-gray-900 text-xs mb-2 flex items-center gap-1.5">
              <Move className="w-4 h-4 text-amber-600" /> Viewport Navigation & Shortcuts
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 bg-gray-50 border border-gray-200 rounded-lg">
                <span className="font-mono font-bold text-gray-900">Scroll Wheel</span>
                <p className="text-gray-500">Smooth zoom anchored at mouse cursor</p>
              </div>
              <div className="p-2 bg-gray-50 border border-gray-200 rounded-lg">
                <span className="font-mono font-bold text-gray-900">Middle Click / Hand</span>
                <p className="text-gray-500">Pan across the infinite CAD canvas</p>
              </div>
              <div className="p-2 bg-gray-50 border border-gray-200 rounded-lg">
                <span className="font-mono font-bold text-gray-900">Spacebar</span>
                <p className="text-gray-500">Play / Pause simulation</p>
              </div>
              <div className="p-2 bg-gray-50 border border-gray-200 rounded-lg">
                <span className="font-mono font-bold text-gray-900">Delete / Backspace</span>
                <p className="text-gray-500">Remove selected CAD component</p>
              </div>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="w-full py-2 bg-[#1E1E1E] hover:bg-[#33383F] text-white rounded-xl font-bold text-xs shadow-md transition-all mt-2"
          >
            Got it, return to workspace
          </button>
        </div>
      </div>
    </div>
  );
};
