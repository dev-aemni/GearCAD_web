import React, { useState } from 'react';
import { Grid, CircleDot, Activity, HelpCircle, Laptop, Smartphone, Cpu } from 'lucide-react';
import { CADLogo } from './CADLogo';
import { DeviceMode } from '../types';

interface HeaderBarProps {
  showGrid: boolean;
  onToggleGrid: () => void;
  showPitchCircles: boolean;
  onTogglePitchCircles: () => void;
  showCenterlines: boolean;
  onToggleCenterlines: () => void;
  onOpenHelp: () => void;
  componentCount: number;
  deviceMode: DeviceMode;
  isDetectedDesktop: boolean;
  onChangeDeviceMode: (mode: DeviceMode) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  showGrid,
  onToggleGrid,
  showPitchCircles,
  onTogglePitchCircles,
  showCenterlines,
  onToggleCenterlines,
  onOpenHelp,
  componentCount,
  deviceMode,
  isDetectedDesktop,
  onChangeDeviceMode,
}) => {
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);

  return (
    <div className="absolute top-3 right-3 sm:top-6 sm:right-6 z-20 flex items-center gap-1.5 sm:gap-2 select-none">
      {/* Brand Logo Display */}
      <div
        id="app-header-brand"
        className="hidden md:flex items-center px-3 py-1.5 control-pill rounded-full mr-1"
      >
        <CADLogo size="sm" />
      </div>

      {/* Device Mode Switcher Pill */}
      <div className="relative">
        <button
          id="btn-device-mode-selector"
          onClick={() => setShowDeviceMenu(!showDeviceMenu)}
          className="control-pill px-2.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-semibold text-[#1E1E1E] hover:bg-gray-100 transition-all cursor-pointer shadow-xs border border-gray-300"
          title="Switch Device UI Optimization (Auto / Desktop / Mobile)"
        >
          {deviceMode === 'auto' ? (
            <Cpu className="w-3.5 h-3.5 text-blue-600" />
          ) : deviceMode === 'desktop' ? (
            <Laptop className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Smartphone className="w-3.5 h-3.5 text-amber-600" />
          )}
          <span className="hidden sm:inline capitalize text-[11px] font-bold">
            {deviceMode === 'auto'
              ? `Auto (${isDetectedDesktop ? 'Desktop' : 'Mobile'})`
              : deviceMode}
          </span>
        </button>

        {showDeviceMenu && (
          <div
            id="device-mode-dropdown"
            className="absolute top-full right-0 mt-2 w-56 bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl shadow-xl p-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-2 duration-150"
          >
            <div className="text-[9px] font-bold uppercase tracking-wider text-gray-500 px-2 py-1">
              Device UI Mode
            </div>
            <button
              onClick={() => {
                onChangeDeviceMode('auto');
                setShowDeviceMenu(false);
              }}
              className={`w-full flex items-center gap-2 p-2 rounded-lg text-left transition-all ${
                deviceMode === 'auto' ? 'bg-blue-50 text-blue-700 font-bold' : 'hover:bg-gray-100 text-gray-800'
              }`}
            >
              <Cpu className="w-4 h-4 text-blue-600" />
              <div>
                <div>Auto Detect</div>
                <div className="text-[10px] text-gray-500 font-normal">
                  {isDetectedDesktop ? 'Currently Desktop' : 'Currently Mobile'}
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                onChangeDeviceMode('desktop');
                setShowDeviceMenu(false);
              }}
              className={`w-full flex items-center gap-2 p-2 rounded-lg text-left transition-all ${
                deviceMode === 'desktop' ? 'bg-emerald-50 text-emerald-700 font-bold' : 'hover:bg-gray-100 text-gray-800'
              }`}
            >
              <Laptop className="w-4 h-4 text-emerald-600" />
              <div>
                <div>Desktop Mode</div>
                <div className="text-[10px] text-gray-500 font-normal">Fast equipment dock + alignment</div>
              </div>
            </button>

            <button
              onClick={() => {
                onChangeDeviceMode('mobile');
                setShowDeviceMenu(false);
              }}
              className={`w-full flex items-center gap-2 p-2 rounded-lg text-left transition-all ${
                deviceMode === 'mobile' ? 'bg-amber-50 text-amber-700 font-bold' : 'hover:bg-gray-100 text-gray-800'
              }`}
            >
              <Smartphone className="w-4 h-4 text-amber-600" />
              <div>
                <div>Mobile Touch Mode</div>
                <div className="text-[10px] text-gray-500 font-normal">Spacious bottom palette + gestures</div>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* CAD Overlay View Controls */}
      <div
        id="cad-view-toggles"
        className="control-pill px-1 sm:px-1.5 py-1 rounded-full flex items-center gap-0.5 sm:gap-1 text-[#1E1E1E] border border-gray-300"
      >
        {/* Grid Toggle */}
        <button
          id="btn-toggle-grid"
          onClick={onToggleGrid}
          className={`p-1.5 rounded-full transition-all cursor-pointer ${
            showGrid ? 'bg-[#1E1E1E] text-white shadow-xs' : 'hover:bg-gray-200 text-[#7F8C8D]'
          }`}
          title="Toggle CAD Grid"
        >
          <Grid className="w-3.5 h-3.5" />
        </button>

        {/* Pitch Circles Toggle */}
        <button
          id="btn-toggle-pitch"
          onClick={onTogglePitchCircles}
          className={`p-1.5 rounded-full transition-all cursor-pointer ${
            showPitchCircles ? 'bg-[#1E1E1E] text-white shadow-xs' : 'hover:bg-gray-200 text-[#7F8C8D]'
          }`}
          title="Toggle Pitch Circles (Pitch Dia)"
        >
          <CircleDot className="w-3.5 h-3.5" />
        </button>

        {/* Centerlines Toggle */}
        <button
          id="btn-toggle-centerlines"
          onClick={onToggleCenterlines}
          className={`p-1.5 rounded-full transition-all cursor-pointer ${
            showCenterlines ? 'bg-[#1E1E1E] text-white shadow-xs' : 'hover:bg-gray-200 text-[#7F8C8D]'
          }`}
          title="Toggle Crosshairs & Kinematic Centerlines"
        >
          <Activity className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Help button */}
      <button
        id="btn-help-modal"
        onClick={onOpenHelp}
        className="control-pill w-8 h-8 rounded-full flex items-center justify-center text-[#1E1E1E] hover:bg-gray-100 transition-all cursor-pointer border border-gray-300"
        title="CAD Controls & Mechanisms Guide"
      >
        <HelpCircle className="w-4 h-4" />
      </button>
    </div>
  );
};
