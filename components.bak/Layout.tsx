
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-amber-600 text-white shadow-lg sticky top-0 z-50 border-b-4 border-amber-700">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center space-x-2 cursor-pointer" 
            onClick={() => setActiveTab('home')}
          >
            <i className="fas fa-hard-hat text-2xl"></i>
            <span className="text-xl font-black tracking-tighter uppercase">ConSafe Insight</span>
          </div>
          <nav className="flex space-x-1 md:space-x-4 text-xs md:text-sm font-bold">
            <button 
              onClick={() => setActiveTab('home')}
              className={`px-3 py-2 rounded-lg transition-all ${activeTab === 'home' ? 'bg-white text-amber-700 shadow-md' : 'hover:bg-amber-500'}`}
            >
              AI 위험 분석
            </button>
            <button 
              onClick={() => setActiveTab('diagnosis')}
              className={`px-3 py-2 rounded-lg transition-all ${activeTab === 'diagnosis' ? 'bg-white text-amber-700 shadow-md' : 'hover:bg-amber-500'}`}
            >
              해당 이미지 Checklist
            </button>
            <button 
              onClick={() => setActiveTab('legal')}
              className={`px-3 py-2 rounded-lg transition-all ${activeTab === 'legal' ? 'bg-white text-amber-700 shadow-md' : 'hover:bg-amber-500'}`}
            >
              산업안전 법령
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-grow">
        {children}
      </main>

      <footer className="bg-gray-900 text-gray-500 py-12 border-t border-gray-800">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <div className="flex justify-center space-x-8 mb-8 text-2xl">
            <a 
              href="tel:02-949-9910" 
              title="Phone: 02-949-9910" 
              className="hover:text-amber-500 transition-colors"
            >
              <i className="fas fa-phone"></i>
            </a>
            <a 
              href="mailto:bignine99@gmail.com" 
              title="Contact: bignine99@gmail.com" 
              className="hover:text-amber-500 transition-colors"
            >
              <i className="fas fa-envelope"></i>
            </a>
            <a 
              href="https://www.ninetynine99.co.kr" 
              target="_blank" 
              rel="noopener noreferrer" 
              title="홈페이지" 
              className="hover:text-amber-500 transition-colors"
            >
              <i className="fas fa-globe"></i>
            </a>
          </div>
          
          <div className="max-w-2xl mx-auto mb-6">
            <p className="text-sm md:text-base leading-relaxed text-white opacity-70 font-medium">
              본 서비스는 AI 기술을 활용한 건설현장 위험도 보조 분석 도구입니다.<br className="hidden md:block" />
              법적 책임은 이용자에게 있으며, 최종 안전 승인은 공인된 안전관리자 또는 관련 기관을 통해 진행하시기 바랍니다.
            </p>
          </div>

          <p className="text-xs md:text-sm tracking-widest font-semibold text-white opacity-50 uppercase">
            (C) 2026 All Right Researved by Ninetynine Inc.
          </p>
        </div>
      </footer>
    </div>
  );
};
