import React, { useState, useEffect, useRef } from 'react';
import liff from '@line/liff';

// ==========================================
// 1. 型定義 & 定数 (変更なし)
// ==========================================
interface SurveyData {
  gender: string;
  age: string;
  pref: string;
  agreed: boolean;
}

interface UserProfile {
  displayName: string;
  pictureUrl?: string;
}

type SurveyErrors = Partial<Record<keyof SurveyData, string>>;

const GENDER_OPTIONS = ['男性', '女性', '回答しない'];
const AGE_OPTIONS = ['10・20代', '30代', '40代', '50代', '60代以上'];
const PREF_OPTIONS = ['大阪府', '兵庫県', '京都府', '奈良県', '滋賀県', '和歌山県', '関西以外'];

// ==========================================
// 2. カスタムフック (変更なし)
// ==========================================
const useLiff = (liffId: string) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    liff.init({ liffId }).then(() => {
      if (liff.isLoggedIn()) {
        liff.getProfile().then(p => {
          setProfile(p as UserProfile);
          setLoadingProfile(false);
        });
      } else {
        setLoadingProfile(false);
      }
    }).catch(console.error);
  }, [liffId]);

  return { profile, loadingProfile };
};

const useSurveyForm = () => {
  const [data, setData] = useState<SurveyData>(() => {
    const saved = localStorage.getItem('hs_survey_data');
    return saved ? (JSON.parse(saved) as SurveyData) : { gender: '', age: '', pref: '', agreed: false };
  });
  const [errors, setErrors] = useState<SurveyErrors>({});
  const [isSending, setIsSending] = useState(false);

  const errorRefs: Record<keyof Omit<SurveyData, 'agreed'>, React.RefObject<HTMLDivElement>> = {
    gender: useRef<HTMLDivElement>(null),
    age: useRef<HTMLDivElement>(null),
    pref: useRef<HTMLDivElement>(null),
  };

  useEffect(() => {
    localStorage.setItem('hs_survey_data', JSON.stringify(data));
  }, [data]);

  const updateData = (patch: Partial<SurveyData>): void => {
    setData(prev => ({ ...prev, ...patch }));
    const key = Object.keys(patch)[0] as keyof SurveyData;
    if (errors[key]) {
      const newErrors = { ...errors };
      delete newErrors[key];
      setErrors(newErrors);
    }
  };

  const validateStep1 = (): boolean => {
    const e: SurveyErrors = {};
    if (!data.gender) e.gender = '未選択';
    if (!data.age) e.age = '未選択';
    if (!data.pref) e.pref = '未選択';
    
    setErrors(e);
    if (Object.keys(e).length > 0) {
      if (window.navigator.vibrate) window.navigator.vibrate([30, 50, 30]);
      const firstErrorKey = Object.keys(e)[0] as keyof typeof errorRefs;
      errorRefs[firstErrorKey]?.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return Object.keys(e).length === 0;
  };

  const sendToLine = async (): Promise<boolean> => {
    setIsSending(true);
    try {
      await liff.sendMessages([{ 
        type: 'text', 
        text: `【利用登録】\n性別: ${data.gender}\n年代: ${data.age}\n居住地: ${data.pref}` 
      }]);
      localStorage.removeItem('hs_survey_data');
      return true;
    } catch {
      alert("送信に失敗しました。LINEアプリ内で操作してください。");
      return false;
    } finally {
      setIsSending(false);
    }
  };

  return { data, errors, updateData, validateStep1, sendToLine, isSending, errorRefs };
};

// ==========================================
// 3. 共通パーツ
// ==========================================
const SelectionGroup = React.forwardRef<HTMLDivElement, {
  label: string; options: string[]; selectedValue: string;
  onChange: (val: string) => void; error?: string; textSizeClass?: string;
}>(({ label, options, selectedValue, onChange, error, textSizeClass = "" }, ref) => (
  <div className="space-y-2 text-left" ref={ref}>
    <div className="flex items-center gap-2 flex-wrap">
      <label className="font-bold text-sm text-gray-900">{label}</label>
      <span className="bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded font-black tracking-tighter">必須</span>
      {error && <span className="text-red-600 text-[11px] font-bold animate-bounce">※選択してください</span>}
    </div>
    <div className={`grid grid-cols-2 gap-1.5 ${textSizeClass}`}>
      {options.map((option, index) => {
        const isSelected = selectedValue === option;
        return (
          <button key={option} type="button" onClick={() => onChange(option)}
            className={`py-2.5 border-2 rounded-xl font-bold transition-all active:scale-95 ${index === options.length - 1 ? 'col-span-2' : ''} ${
              isSelected ? 'border-blue-800 bg-blue-50 text-blue-800 shadow-sm' : 'border-gray-200 bg-white text-gray-500'
            }`}>
            {option}
          </button>
        );
      })}
    </div>
  </div>
));

// ==========================================
// 4. プログレスバー (濃い青・上端固定)
// ==========================================
const ProgressSteps: React.FC<{ currentStep: 1 | 2 | 3 | 4 }> = ({ currentStep }) => {
  if (currentStep === 4) return null;
  const steps = [{ id: 1, label: '入力' }, { id: 2, label: '規約' }, { id: 3, label: '確認' }];

  return (
    /* sticky を止めて fixed にし、z-index を最大にして常に最前面へ */
    <div className="fixed top-0 left-0 right-0 z-[100] bg-white/95 backdrop-blur-md py-3 border-b border-gray-200 shadow-md">
      <div className="flex items-center justify-between relative max-w-[280px] mx-auto px-4">
        <div className="absolute top-4 left-4 right-4 h-0.5 bg-gray-300 z-0" />
        {steps.map((step) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;
          return (
            <div key={step.id} className="flex flex-col items-center flex-1 relative z-20">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                isActive ? 'bg-blue-800 border-blue-200 text-white scale-110 shadow-md' :
                isCompleted ? 'bg-gray-600 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-400'
              }`}>
                {isCompleted ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg> : <span className="text-sm font-black">{step.id}</span>}
              </div>
              <span className={`text-[10px] mt-1 font-black ${isActive ? 'text-blue-800' : 'text-gray-500'}`}>{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 5. 各ステップの画面
// ==========================================
const Step1Survey: React.FC<{ 
  data: SurveyData; 
  setData: (p: Partial<SurveyData>) => void; 
  errors: SurveyErrors; 
  onNext: () => void; 
  errorRefs: Record<string, React.RefObject<HTMLDivElement>>; 
}> = ({ data, setData, errors, onNext, errorRefs }) => (
  <div className="animate-in fade-in pb-28 space-y-4">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-6">
      <h2 className="text-lg font-black text-gray-900 border-l-4 border-blue-800 pl-3">1. お客様について</h2>
      <SelectionGroup ref={errorRefs.gender} label="性別" options={GENDER_OPTIONS} selectedValue={data.gender} onChange={(v) => setData({ gender: v })} error={errors.gender} />
      <SelectionGroup ref={errorRefs.age} label="年代" options={AGE_OPTIONS} selectedValue={data.age} onChange={(v) => setData({ age: v })} error={errors.age} />
      <SelectionGroup ref={errorRefs.pref} label="お住まい" options={PREF_OPTIONS} selectedValue={data.pref} onChange={(v) => setData({ pref: v })} error={errors.pref} textSizeClass="text-sm" />
    </div>
    <div className="fixed bottom-0 left-0 right-0 p-4 bg-gray-50/90 backdrop-blur-md border-t border-gray-200 z-40">
      <button onClick={onNext} className="w-full py-4 bg-blue-800 text-white rounded-xl font-black text-lg shadow-lg active:scale-95 transition-all">次へ進む</button>
    </div>
  </div>
);

const Step2Terms: React.FC<{ 
  data: SurveyData; 
  setData: (p: Partial<SurveyData>) => void; 
  hasScrolled: boolean; 
  setHasScrolled: (s: boolean) => void; 
  onNext: () => void; 
  onBack: () => void; 
}> = ({ data, setData, hasScrolled, setHasScrolled, onNext, onBack }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // 規約が表示された際、スクロールが必要かどうかを判定
  useEffect(() => {
    if (scrollRef.current) {
      const { scrollHeight, clientHeight } = scrollRef.current;
      // コンテンツが枠内に収まっている（スクロール不要）場合は、既読とする
      if (scrollHeight <= clientHeight + 5) {
        setHasScrolled(true);
      }
    }
  }, [setHasScrolled]);

  return (
    <div className="animate-in slide-in-from-right pb-28 space-y-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
        <h2 className="text-lg font-black text-gray-900 border-l-4 border-blue-800 pl-3">2. 利用規約</h2>
        <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
          <p className="text-[11px] text-blue-900 font-bold mb-2">
            {hasScrolled ? '内容をご確認のうえ、同意をお願いします' : '文章を一番下までスクロールしてください'}
          </p>
          <div 
            ref={scrollRef}
            onScroll={(e) => { 
              const t = e.currentTarget; 
              if (t.scrollHeight - t.scrollTop <= t.clientHeight + 25) setHasScrolled(true); 
            }}
            className="h-60 bg-white border border-gray-300 rounded-lg p-3 text-[12px] overflow-y-scroll text-gray-700 leading-relaxed shadow-inner touch-pan-y"
          >
            <strong>【重要：利用規約】</strong><br /><br />
            第1条（目的）<br />
            本規約は、当サービスの利用条件を定めるものです。<br /><br />
            第1条（目的）<br />
            本規約は、当サービスの利用条件を定めるものです。<br /><br />
            第1条（目的）<br />
            本規約は、当サービスの利用条件を定めるものです。<br /><br />
            第1条（目的）<br />
            本規約は、当サービスの利用条件を定めるものです。<br /><br />
            第2条（個人情報）<br />
            入力いただいたデータは適切に管理いたします。
            <br /><br />---<br />
            ご確認ありがとうございます。
          </div>
          <label className={`flex items-center justify-center gap-3 mt-4 py-3 px-4 rounded-xl transition-all border-2 ${
            !hasScrolled ? 'opacity-40 border-transparent bg-gray-100 cursor-not-allowed' : 
            data.agreed ? 'bg-green-100 border-green-600' : 'bg-white border-blue-800 shadow-sm animate-pulse'
          }`}>
            <input type="checkbox" checked={data.agreed} disabled={!hasScrolled} onChange={(e) => setData({ agreed: e.target.checked })} className="w-6 h-6 rounded accent-blue-800" />
            <span className="font-black text-gray-900 text-base">規約に同意する</span>
          </label>
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gray-50/90 backdrop-blur-md border-t border-gray-200 z-40 flex gap-3">
        <button onClick={onBack} className="flex-1 py-4 bg-white border-2 border-gray-200 text-gray-500 rounded-xl font-bold text-base active:scale-95">戻る</button>
        <button onClick={onNext} disabled={!data.agreed} className={`flex-[2] py-4 rounded-xl font-black text-lg shadow-lg active:scale-95 transition-all ${data.agreed ? 'bg-blue-800 text-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>次へ進む</button>
      </div>
    </div>
  );
};

const Step3Confirm: React.FC<{ data: SurveyData; profile: UserProfile | null; loadingProfile: boolean; isSending: boolean; onSubmit: () => void; onBack: () => void; }> = ({ data, profile, loadingProfile, isSending, onSubmit, onBack }) => (
  <div className="animate-in slide-in-from-right pb-28 space-y-4">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
      <h2 className="text-lg font-black text-gray-900 border-l-4 border-blue-800 pl-3">3. 最終確認</h2>
      {loadingProfile ? <div className="h-20 bg-gray-50 rounded-xl animate-pulse" /> : profile && (
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
          <img src={profile.pictureUrl} className="w-12 h-12 rounded-full border-2 border-white" alt="p" />
          <p className="font-black text-gray-800">{profile.displayName} 様</p>
        </div>
      )}
      <div className="space-y-3 px-1">
        {[{ l: '性別', v: data.gender }, { l: '年代', v: data.age }, { l: 'お住まい', v: data.pref }].map(i => (
          <div key={i.l} className="flex justify-between border-b border-gray-100 pb-2"><span className="text-gray-400 font-bold text-sm">{i.l}</span><span className="font-black text-gray-800">{i.v}</span></div>
        ))}
      </div>
    </div>
    <div className="fixed bottom-0 left-0 right-0 p-4 bg-gray-50/90 backdrop-blur-md border-t border-gray-200 z-40 flex gap-3">
      <button onClick={onBack} className="flex-1 py-4 bg-white border-2 border-gray-200 text-gray-500 rounded-xl font-bold text-base active:scale-95">戻る</button>
      <button onClick={onSubmit} disabled={isSending} className="flex-[2] py-4 bg-blue-800 text-white rounded-xl font-black text-lg shadow-lg active:scale-95 transition-all">{isSending ? '送信中...' : 'この内容で登録'}</button>
    </div>
  </div>
);

// ==========================================
// 6. メイン
// ==========================================
const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [hasScrolled, setHasScrolled] = useState(false);
  const { profile, loadingProfile } = useLiff(import.meta.env.VITE_LIFF_ID);
  const { data, errors, updateData, validateStep1, sendToLine, isSending, errorRefs } = useSurveyForm();

  return (
    <div className="bg-gray-50 min-h-screen font-sans text-gray-900 select-none overflow-x-hidden">
      <header className="bg-white pt-6 pb-2 px-8 text-center border-b border-gray-100 shadow-sm">
        <h1 className="text-xl font-black text-gray-900 tracking-tighter">利用登録・規約同意</h1>
        <p className="text-[11px] leading-relaxed text-gray-500 font-bold mt-1">阪神高速の走行実績に応じた限定クーポンをお届けするため<br />プロフィールの入力と利用規約への同意をお願いします。</p>
      </header>

      <main className="px-5 max-w-md mx-auto pt-20">
        <ProgressSteps currentStep={step} />

        {step === 1 && <Step1Survey data={data} setData={updateData} errors={errors} onNext={() => validateStep1() && setStep(2)} errorRefs={errorRefs} />}
        {step === 2 && <Step2Terms data={data} setData={updateData} hasScrolled={hasScrolled} setHasScrolled={setHasScrolled} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <Step3Confirm data={data} profile={profile} loadingProfile={loadingProfile} isSending={isSending} onSubmit={async () => (await sendToLine()) && setStep(4)} onBack={() => setStep(2)} />}
        {step === 4 && (
          <div className="animate-in zoom-in py-12 px-6 text-center space-y-6 bg-white rounded-3xl shadow-xl border border-gray-100 mt-10">
            <div className="w-20 h-20 bg-blue-50 text-blue-800 rounded-full flex items-center justify-center mx-auto animate-bounce border-4 border-white shadow-md">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-2xl font-black">登録完了！</h2>
            <button onClick={() => liff.closeWindow()} className="w-full py-4 bg-gray-900 text-white rounded-xl font-black text-lg shadow-xl active:scale-95">画面を閉じる</button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;