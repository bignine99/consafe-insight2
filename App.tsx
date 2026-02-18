import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Layout } from './components/Layout';
import { analyzeFireRisk } from './services/geminiService';
import { ApiKeyModal } from './components/ApiKeyModal';
import { AnalysisResult, ChecklistItem } from './types';

const GRADE_THEMES: Record<string, any> = {
  'A': { bg: 'from-emerald-400 to-teal-600', lightBg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200', glow: 'shadow-[0_0_50px_rgba(16,185,129,0.4)]', label: '안전', icon: 'fa-shield-halved' },
  'B': { bg: 'from-blue-400 to-indigo-600', lightBg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200', glow: 'shadow-[0_0_50px_rgba(59,130,246,0.4)]', label: '양호', icon: 'fa-check-double' },
  'C': { bg: 'from-amber-400 to-orange-500', lightBg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200', glow: 'shadow-[0_0_60px_rgba(245,158,11,0.5)]', label: '주의', icon: 'fa-triangle-exclamation' },
  'D': { bg: 'from-orange-500 to-red-500', lightBg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200', glow: 'shadow-[0_0_50px_rgba(249,115,22,0.4)]', label: '미흡', icon: 'fa-bolt' },
  'E': { bg: 'from-red-600 to-rose-800', lightBg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200', glow: 'shadow-[0_0_60px_rgba(220,38,38,0.5)]', label: '위험', icon: 'fa-person-falling' }
};

const RealisticSiren = () => (
  <div className="flex justify-center mb-6 transform scale-90 md:scale-100 relative z-0">
    <div className="siren-container">
      <div className="siren-aura-pro"></div>
      <div className="siren-glass-pro">
        <div className="siren-bulb"></div>
      </div>
      <div className="siren-base-pro">
        <div className="siren-slots">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="siren-slot"></div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const SkeletonReport = () => (
  <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl border border-slate-100 animate-pulse">
    <div className="h-8 w-48 bg-slate-200 rounded-lg mb-4"></div>
    <div className="h-4 w-full bg-slate-100 rounded mb-2"></div>
    <div className="h-4 w-2/3 bg-slate-100 rounded"></div>
  </div>
);

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 1, text: "현장 자재 적치 높이가 1.8m 이내입니까?", category: "자재적치" },
  { id: 2, text: "인화성 물질이 별도 저장소에 있습니까?", category: "위험물관리" },
  { id: 3, text: "비상구 주위가 확보되어 있습니까?", category: "통로확보" },
  { id: 4, text: "자재 결속 상태가 양호합니까?", category: "전도방지" },
  { id: 5, text: "추락 위험 요소가 제거되었습니까?", category: "현장정돈" }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [currentLog, setCurrentLog] = useState("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [checkedItems, setCheckedItems] = useState<number[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [apiKey, setApiKey] = useState<string | null>(localStorage.getItem("consafe_api_key"));

  // 카메라 스트림이 활성화되거나 UI가 열릴 때 비디오 연결
  useEffect(() => {
    if (isCameraOpen && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(e => console.error("Video play failed:", e));
    }
  }, [isCameraOpen, stream]);

  useEffect(() => {
    let logInterval: any;
    if (analyzing) {
      const logs = ["데이터 로드...", "개체 스캔...", "위험 요인 식별...", "리포트 생성..."];
      let logIdx = 0;
      setCurrentLog(logs[0]);
      logInterval = setInterval(() => {
        logIdx = (logIdx + 1) % logs.length;
        setCurrentLog(logs[logIdx]);
      }, 1000);
    }
    return () => { clearInterval(logInterval); };
  }, [analyzing]);

  const openCamera = async () => {
    setError(null);
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      setStream(newStream);
      setIsCameraOpen(true);
    } catch (err) {
      setError("카메라를 시작할 수 없습니다. 권한 설정을 확인해주세요.");
    }
  };

  const closeCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraOpen(false);
  }, [stream]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d')?.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setImage(dataUrl);
      closeCamera();
      startAnalysisProcess(dataUrl);
    }
  };

  const startAnalysisProcess = async (capturedImage: string) => {
    setAnalyzing(true);
    setAnalysisResult(null);
    setError(null);
    setCheckedItems([]); // 새로운 분석 시 체크리스트 초기화
    try {
      const result = await analyzeFireRisk(capturedImage.split(',')[1], apiKey!);
      setAnalysisResult(result);
    } catch (err: any) {
      setError(err.message || "AI 분석 도중 문제가 발생했습니다.");
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setImage(null);
    setAnalysisResult(null);
    setError(null);
    setCheckedItems([]);
  };

  const currentChecklist = analysisResult?.checklist || DEFAULT_CHECKLIST;
  const diagnosisScore = Math.round((checkedItems.length / currentChecklist.length) * 100);

  const LEGAL_DATA = [
    {
      title: "산업안전보건법",
      subtitle: "근로자의 안전 및 보건 유지·증진",
      content: "산업안전보건법은 건설현장에서 발생하는 산업재해를 예방하기 위한 가장 기본이 되는 법률입니다. 사업주는 안전보건관리체계를 구축하고 위험성평가를 실시해야 합니다.",
      items: ["제38조 (안전조치)", "제39조 (보건조치)", "제14조 (관리감독자)"]
    },
    {
      title: "중대재해 처벌법",
      subtitle: "안전 및 보건 확보의무 위반 처벌",
      content: "중대재해 발생 시 사업주나 경영책임자 등에게 책임을 묻는 법안으로, 실질적인 안전관리 역량을 확보하고 재발 방지 대책 수립을 의무화하고 있습니다.",
      items: ["제4조 (확보의무)", "제6조 (처벌기준)", "제15조 (교육의무)"]
    },
    {
      title: "산업안전보건기준에 관한 규칙",
      subtitle: "구체적 안전기준 명시",
      content: "현장에서 준수해야 할 세부적인 기술 지침을 담고 있습니다. 추락 방지 조치, 낙하물 방지망 설치 기준 등이 상세히 기술되어 있습니다.",
      items: ["제42조 (추락 방지)", "제14조 (낙하물 방지)", "제328조 (전기 위험 방지)"]
    }
  ];

  if (!apiKey) { return <ApiKeyModal onConnect={setApiKey} />; }
  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === 'home' && (
          <div className="animate-fade-in">
            {!image && !isCameraOpen && (
              <div className="text-center py-6 md:py-12 space-y-8">
                <div className="relative mx-auto max-w-4xl">
                  <RealisticSiren />
                  <h1 className="text-4xl md:text-7xl font-black text-slate-900 leading-[1.9] tracking-tight">
                    건설현장 <span className="text-amber-600">위험요인</span><br />
                    실시간 AI 분석
                  </h1>
                  <p className="text-lg md:text-xl text-slate-500 font-semibold mt-10 max-w-2xl mx-auto opacity-80 leading-relaxed">
                    현장 사진을 분석하여 산업안전보건법 기준에 따른<br className="hidden md:block" />
                    위험 요소를 식별하고 개선 대책을 제시합니다.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-center gap-6 pt-6 px-4">
                  <button onClick={openCamera} className="px-10 py-5 bg-amber-600 text-white rounded-2xl text-xl font-bold shadow-xl hover:bg-amber-700 transition transform hover:-translate-y-1 flex items-center justify-center space-x-3">
                    <i className="fas fa-camera"></i>
                    <span>현장 정밀 촬영</span>
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className="px-10 py-5 bg-slate-900 text-white rounded-2xl text-xl font-bold shadow-xl hover:bg-black transition transform hover:-translate-y-1 flex items-center justify-center space-x-3">
                    <i className="fas fa-file-arrow-up"></i>
                    <span>이미지 업로드</span>
                  </button>
                  <input type="file" ref={fileInputRef} onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => { setImage(ev.target?.result as string); startAnalysisProcess(ev.target?.result as string); };
                      reader.readAsDataURL(file);
                    }
                  }} className="hidden" />
                </div>
              </div>
            )}

            {isCameraOpen && (
              <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-between select-none overflow-hidden overscroll-none touch-none">
                {/* 상단 컨트롤 영역 */}
                <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-[110] bg-gradient-to-b from-black/60 to-transparent">
                  <div className="text-white/90">
                    <h3 className="text-lg font-bold">현장 분석 모드</h3>
                    <p className="text-xs text-white/60">안전 요소를 정점에 맞춰주세요</p>
                  </div>
                  <button
                    onClick={closeCamera}
                    className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full text-white flex items-center justify-center hover:bg-white/40 active:scale-95 transition-all"
                  >
                    <i className="fas fa-times text-xl"></i>
                  </button>
                </div>

                {/* 중앙 라이브 뷰 */}
                <div className="relative w-full h-full">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover pointer-events-none"
                  />

                  {/* 중앙 가이드 라인 */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-64 border-2 border-white/30 rounded-3xl relative">
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full pb-4 text-white/40 text-xs font-mono tracking-widest uppercase text-center w-full">Target Area</div>
                    </div>
                  </div>
                </div>

                {/* 하단 캡처 및 안내 영역 */}
                <div className="absolute bottom-0 left-0 right-0 p-10 flex flex-col items-center space-y-8 bg-gradient-to-t from-black/80 to-transparent z-[110]">
                  <div className="text-center space-y-2 px-6">
                    <p className="text-white/90 text-sm font-bold animate-pulse">화면 하단 버튼을 눌러 촬영하세요</p>
                    <p className="text-[10px] text-white/40 leading-relaxed max-w-[280px]">
                      본 서비스는 AI 위험도 보조 분석 도구이며, 최종 승인은<br />안전관리자 또는 관련 기관을 통해 진행하시기 바랍니다.
                    </p>
                  </div>

                  <div className="relative pb-6">
                    <button
                      onClick={capturePhoto}
                      className="w-22 h-22 bg-white rounded-full border-[8px] border-white/20 shadow-[0_0_50px_rgba(255,255,255,0.4)] active:scale-90 transition-all focus:outline-none"
                      style={{ WebkitTapHighlightColor: 'transparent' }}
                    >
                      <div className="w-full h-full rounded-full border-2 border-slate-900/10"></div>
                    </button>
                    <div className="absolute -inset-4 bg-white/5 rounded-full -z-10 animate-ping duration-1000 opacity-20"></div>
                  </div>
                </div>

                <canvas ref={canvasRef} className="hidden" />
              </div>
            )}

            {(image || analyzing || error) && !isCameraOpen && (
              <div className="max-w-4xl mx-auto space-y-6 pb-12 mt-4">
                {error && (
                  <div className="bg-red-50 border-2 border-red-200 p-6 rounded-3xl flex items-center space-x-4 text-red-700 animate-fade-in shadow-lg">
                    <i className="fas fa-circle-exclamation text-2xl"></i>
                    <div className="flex-1 font-bold">{error}</div>
                    <button onClick={reset} className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm">다시 시도</button>
                  </div>
                )}

                <div className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 relative">
                  <div className="relative aspect-video bg-slate-900 flex items-center justify-center">
                    {image && <img src={image} className="max-h-full max-w-full object-contain" alt="Target" />}
                    {analysisResult && analysisResult.hazards.map((h, idx) => {
                      const [ymin, xmin, ymax, xmax] = h.box_2d;
                      return (
                        <div key={idx} className="hazard-box-siren" style={{ top: `${ymin / 10}%`, left: `${xmin / 10}%`, width: `${(xmax - xmin) / 10}%`, height: `${(ymax - ymin) / 10}%` }}>
                          <div className="hazard-label">{h.object} ({h.riskLevel})</div>
                          <div className="hazard-siren-icon"><i className="fas fa-bullhorn animate-pulse"></i></div>
                        </div>
                      );
                    })}
                    {analyzing && (
                      <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center backdrop-blur-sm z-40">
                        <div className="analysis-grid"></div><div className="scan-line"></div>
                        <div className="bg-slate-900/95 border border-amber-500 p-6 rounded-2xl w-full max-w-xs shadow-2xl relative z-50">
                          <div className="flex items-center space-x-3">
                            <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                            <div className="text-white font-mono text-xs uppercase tracking-widest">{currentLog}</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {analyzing && <SkeletonReport />}

                {analysisResult && (
                  <div className="bg-white p-8 md:p-12 rounded-[3rem] shadow-2xl border border-slate-100 animate-slide-up relative overflow-hidden">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-10 pb-8 border-b">
                      <div className="text-center md:text-left space-y-2">
                        <h2 className="text-4xl font-black text-slate-900">현장 안전 정밀 진단</h2>
                        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">{new Date().toLocaleString()}</p>
                      </div>
                      <div className={`w-36 h-36 rounded-3xl bg-gradient-to-br ${GRADE_THEMES[analysisResult.overallGrade].bg} p-1 ${GRADE_THEMES[analysisResult.overallGrade].glow}`}>
                        <div className="w-full h-full bg-white rounded-2xl flex flex-col items-center justify-center">
                          <span className={`text-[10px] font-black uppercase mb-1 ${GRADE_THEMES[analysisResult.overallGrade].text}`}>Safety Grade</span>
                          <div className={`text-6xl font-black ${GRADE_THEMES[analysisResult.overallGrade].text}`}>{analysisResult.overallGrade}</div>
                        </div>
                      </div>
                    </div>
                    <div className={`p-8 rounded-3xl mb-10 border-2 ${GRADE_THEMES[analysisResult.overallGrade].border} ${GRADE_THEMES[analysisResult.overallGrade].lightBg}`}>
                      <p className="text-slate-800 font-bold text-xl leading-relaxed italic">"{analysisResult.summary}"</p>
                    </div>
                    <div className="grid gap-8 mb-12">
                      {analysisResult.hazards.map((h, i) => (
                        <div key={i} className="bg-slate-50 border border-slate-100 p-8 rounded-3xl shadow-sm border-l-[12px] border-l-slate-900">
                          <div className="flex justify-between items-start mb-6">
                            <h4 className="font-black text-slate-900 text-2xl flex items-center">
                              <span className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center mr-4 shadow-lg">{i + 1}</span>
                              {h.object}
                            </h4>
                            <span className="text-xs font-black text-red-600 bg-red-50 px-4 py-1.5 rounded-full uppercase border-2 border-red-100">{h.riskLevel}</span>
                          </div>
                          <p className="text-base text-slate-600 mb-6 font-medium leading-relaxed">{h.description}</p>
                          <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-inner">
                            <div className="text-xs font-black text-amber-600 mb-2 uppercase tracking-widest">Action Required</div>
                            <p className="text-base text-slate-800 font-bold leading-relaxed">{h.suggestion}</p>
                            <div className="mt-4 pt-4 border-t border-slate-50 text-[11px] font-bold text-slate-400">법적 근거: {h.legal_basis}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button onClick={reset} className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black shadow-2xl hover:bg-black transition-all">새로운 분석 시작하기</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'diagnosis' && (
          <div className="max-w-2xl mx-auto animate-fade-in py-10">
            <h2 className="text-4xl font-black text-slate-900 mb-10 text-center tracking-tight">해당 이미지 Checklist</h2>
            <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100">
              <div className="bg-slate-900 p-10 text-white flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs font-black uppercase mb-1 tracking-widest">
                    {analysisResult ? "분석 기반 이행률" : "기본 점검 이행률"}
                  </p>
                  <div className="text-6xl font-black">{diagnosisScore}%</div>
                </div>
                <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center shadow-inner">
                  <i className="fas fa-clipboard-check text-4xl text-amber-400"></i>
                </div>
              </div>
              <div className="p-8 space-y-4">
                {currentChecklist.map(item => (
                  <div key={item.id} onClick={() => setCheckedItems(prev => prev.includes(item.id) ? prev.filter(i => i !== item.id) : [...prev, item.id])}
                    className={`flex items-center p-6 rounded-3xl border-2 transition-all cursor-pointer ${checkedItems.includes(item.id) ? 'border-emerald-500 bg-emerald-50 shadow-md' : 'border-slate-50 hover:border-slate-200'}`}>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mr-6 transition-transform ${checkedItems.includes(item.id) ? 'bg-emerald-500 text-white scale-110' : 'bg-slate-100 text-slate-400'}`}>
                      <i className={`fas ${checkedItems.includes(item.id) ? 'fa-check' : 'fa-minus'}`}></i>
                    </div>
                    <div className="flex-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">{item.category}</span>
                      <div className="text-lg font-bold text-slate-700 leading-tight">{item.text}</div>
                    </div>
                  </div>
                ))}
                {!analysisResult && (
                  <div className="text-center py-4 px-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                    <p className="text-slate-500 text-sm font-medium">💡 이미지 분석을 완료하면 현장 맞춤형 체크리스트가 생성됩니다.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'legal' && (
          <div className="max-w-4xl mx-auto animate-fade-in py-10">
            <h2 className="text-4xl font-black text-slate-900 mb-10 text-center tracking-tight">산업 안전 보건 관련 법령</h2>
            <div className="grid gap-8">
              {LEGAL_DATA.map((legal, index) => (
                <div key={index} className="bg-white rounded-[2rem] shadow-xl p-8 border border-slate-100 hover:shadow-2xl transition-all border-t-[8px] border-t-amber-600">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 mb-1">{legal.title}</h3>
                      <p className="text-amber-600 font-bold text-sm uppercase tracking-widest">{legal.subtitle}</p>
                    </div>
                    <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center">
                      <i className="fas fa-gavel text-amber-600 text-2xl"></i>
                    </div>
                  </div>
                  <p className="text-slate-600 mb-8 leading-relaxed font-medium">{legal.content}</p>
                  <div className="flex flex-wrap gap-3">
                    {legal.items.map((item, idx) => (
                      <span key={idx} className="bg-slate-100 text-slate-800 px-4 py-2 rounded-xl text-sm font-bold border border-slate-200">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 p-8 bg-slate-900 text-white rounded-[2rem] shadow-2xl">
              <div className="flex items-center space-x-4 mb-4 text-amber-400">
                <i className="fas fa-info-circle text-2xl"></i>
                <h4 className="text-xl font-black">안내사항</h4>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                위 내용은 대표적인 법령의 요약본입니다. 실제 현장 적용 시에는 국가법령정보센터(www.law.go.kr)에서 최신 개정 법령 원문을 확인하시기 바랍니다.
              </p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default App;