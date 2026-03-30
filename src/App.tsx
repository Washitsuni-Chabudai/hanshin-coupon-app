import React, { useState, useEffect } from 'react';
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
      triggerHaptic('error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  return { data, errors, updateData, validateStep1, sendToLine, isSending };
};

// ==========================================
// 3. 共通ヘルパー & パーツ (余白を微減)
// ==========================================

const triggerHaptic = (type: 'light' | 'medium' | 'error'): void => {
  if (typeof window === 'undefined' || !window.navigator.vibrate) return;
  if (type === 'light') window.navigator.vibrate(10);
  if (type === 'medium') window.navigator.vibrate(20);
  if (type === 'error') window.navigator.vibrate([30, 50, 30]);
};

const SelectionGroup: React.FC<{
  label: string; options: string[]; selectedValue: string;
  onChange: (val: string) => void; error?: string; textSizeClass?: string;
}> = ({ label, options, selectedValue, onChange, error, textSizeClass = "" }) => (
  <div className="space-y-2 text-left">
    <div className="flex items-center gap-2 flex-wrap min-h-[20px]">
      <label className="font-bold text-xs">{label}</label>
      <span className="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded uppercase">必須</span>
      {error && <span className="text-red-500 text-[10px] font-bold animate-pulse">! {error}</span>}
    </div>
    <div className={`grid grid-cols-2 gap-1.5 ${textSizeClass}`}>
      {options.map((option, index) => {
        const isSelected = selectedValue === option;
        return (
          <button key={option} type="button" onClick={() => { triggerHaptic('light'); onChange(option); }}
            className={`py-2.5 border-2 rounded-xl font-bold transition-all active:scale-95 ${index === options.length - 1 ? 'col-span-2' : ''} ${
              isSelected ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'
            }`}>
            {option}
          </button>
        );
      })}
    </div>
  </div>
);

const PrimaryButton: React.FC<{
  onClick: () => void; label: string; disabled?: boolean; loading?: boolean; className?: string;
}> = ({ onClick, label, disabled = false, loading = false, className = "" }) => (
  <button type="button" onClick={() => { triggerHaptic('medium'); onClick(); }} disabled={disabled || loading}
    className={`w-full py-4 border-2 rounded-xl font-bold text-base shadow-sm active:scale-95 transition-all ${
      disabled || loading ? 'bg-gray-50 border-gray-100 text-gray-300' : 'bg-white border-hanshin-green text-hanshin-green hover:bg-green-50'
    } ${className}`}>
    {loading ? "送信中..." : label}
  </button>
);

// ==========================================
// 4. プログレスインジケーター (小型化)
// ==========================================
const ProgressSteps: React.FC<{ currentStep: 1 | 2 | 3 | 4 }> = ({ currentStep }) => {
  if (currentStep === 4) return null;

  const steps = [
    { id: 1, label: 'アンケート' },
    { id: 2, label: '規約' },
    { id: 3, label: '確認' },
  ];

  return (
    <div className="w-full py-3 px-2 bg-white rounded-xl shadow-sm border border-gray-100 mb-4 animate-in fade-in duration-500">
      <div className="flex items-center justify-between relative max-w-[280px] mx-auto">
        <div className="absolute top-4.5 left-0 right-0 h-1 bg-gray-100 rounded-full z-0 translate-y-[-2px]" />
        <div 
          className="absolute top-4.5 left-0 h-1 bg-hanshin-green rounded-full z-10 transition-all duration-500 ease-out translate-y-[-2px]"
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        />
        {steps.map((step) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;
          return (
            <div key={step.id} className="flex flex-col items-center flex-1 relative z-20">
              <div 
                className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  isActive ? 'bg-hanshin-green border-green-100 text-white shadow-md' :
                  isCompleted ? 'bg-hanshin-green border-hanshin-green text-white' :
                  'bg-white border-gray-100 text-gray-300'
                }`}
              >
                <span className="text-sm font-black">{step.id}</span>
              </div>
              <span className={`text-[9px] font-bold mt-1 transition-colors ${
                isActive ? 'text-gray-900' : 'text-gray-400'
              }`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 5. 各ステップの画面 (余白の最適化)
// ==========================================

const Step1Survey: React.FC<{ data: SurveyData; setData: (p: Partial<SurveyData>) => void; errors: SurveyErrors; onNext: () => void; }> = ({ data, setData, errors, onNext }) => (
  <div className="animate-in fade-in duration-500 space-y-3">
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-4">
      <SelectionGroup label="性別" options={GENDER_OPTIONS} selectedValue={data.gender} onChange={(v) => setData({ gender: v })} error={errors.gender} />
      <SelectionGroup label="年代" options={AGE_OPTIONS} selectedValue={data.age} onChange={(v) => setData({ age: v })} error={errors.age} textSizeClass="text-sm" />
      <SelectionGroup label="居住地" options={PREF_OPTIONS} selectedValue={data.pref} onChange={(v) => setData({ pref: v })} error={errors.pref} textSizeClass="text-xs" />
    </div>
    <PrimaryButton label="次へ進む" onClick={onNext} />
  </div>
);

const Step2Terms: React.FC<{ data: SurveyData; setData: (p: Partial<SurveyData>) => void; hasScrolled: boolean; setHasScrolled: (s: boolean) => void; onNext: () => void; onBack: () => void; }> = ({ data, setData, hasScrolled, setHasScrolled, onNext, onBack }) => (
  <div className="animate-in slide-in-from-right duration-300 space-y-3">
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
      <div className="bg-blue-50 rounded-lg p-3 space-y-3 text-left border border-blue-100">
        <p className="text-[10px] text-blue-800 leading-tight font-bold">最後までスクロールして内容をご確認ください。</p>
        <div onScroll={(e) => { const t = e.currentTarget; if (t.scrollHeight - t.scrollTop <= t.clientHeight + 5) setHasScrolled(true); }}
          className="h-44 bg-white border border-gray-200 rounded-md p-3 text-[10px] overflow-y-scroll text-gray-600 leading-relaxed"
        >
          <strong>【利用規約】</strong><br /><br />
          <strong>第1条（目的）</strong><br />本規約は、阪神高速道路株式会社が提供するサービス...<br /><br />
          <strong>第2条（個人情報の取扱い）</strong><br />取得したデータは厳重に管理し、法令を遵守します。<br /><br />
          <strong>第3条（サービスの変更）</strong><br />事前の通知なくサービス内容を変更することがあります。<br /><br />
          （...中略...）<br /><br />
          <strong>第8条（同意）</strong><br />規約に同意の上、以下のチェックを入れてください。
        </div>
        <label className={`flex items-center justify-center gap-3 py-1 transition-all ${!hasScrolled ? 'opacity-30' : 'opacity-100 cursor-pointer'}`}>
          <input type="checkbox" checked={data.agreed} disabled={!hasScrolled} onChange={(e) => setData({ agreed: e.target.checked })} className="w-5 h-5 rounded accent-hanshin-green" />
          <span className="font-bold text-gray-800 text-xs">規約に同意する</span>
        </label>
      </div>
    </div>
    <div className="flex gap-2">
      <button type="button" onClick={onBack} className="flex-1 py-3 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold text-sm active:scale-95">戻る</button>
      <PrimaryButton label="確認へ進む" onClick={onNext} disabled={!data.agreed} className="flex-[2]" />
    </div>
  </div>
);

const Step3Confirm: React.FC<{ data: SurveyData; profile: UserProfile | null; loadingProfile: boolean; isSending: boolean; onSubmit: () => void; onBack: () => void; }> = ({ data, profile, loadingProfile, isSending, onSubmit, onBack }) => (
  <div className="animate-in slide-in-from-right duration-300 space-y-3">
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6 text-center">
      {loadingProfile ? (
        <div className="flex flex-col items-center gap-2 pb-4 border-b border-gray-50 animate-pulse">
          <div className="w-16 h-16 bg-gray-200 rounded-full" />
          <div className="h-4 w-24 bg-gray-100 rounded" />
        </div>
      ) : profile && (
        <div className="flex flex-col items-center gap-2 pb-4 border-b border-gray-50">
          <img src={profile.pictureUrl} className="w-16 h-16 rounded-full border-2 border-green-50 shadow-sm" alt="profile" />
          <p className="font-bold text-base text-gray-800">{profile.displayName} 様</p>
        </div>
      )}
      <div className="space-y-4 text-xs">
        <div className="flex justify-between items-center"><span className="text-gray-400 font-bold">性別</span><span className="font-bold text-gray-800 bg-gray-50 px-2 py-1 rounded">{data.gender}</span></div>
        <div className="flex justify-between items-center"><span className="text-gray-400 font-bold">年代</span><span className="font-bold text-gray-800 bg-gray-50 px-2 py-1 rounded">{data.age}</span></div>
        <div className="flex justify-between items-center"><span className="text-gray-400 font-bold">居住地</span><span className="font-bold text-gray-800 bg-gray-50 px-2 py-1 rounded">{data.pref}</span></div>
      </div>
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onBack} className="flex-1 py-3 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold text-sm active:scale-95">戻る</button>
        <PrimaryButton label="この内容で登録" onClick={onSubmit} loading={isSending} className="flex-[2]" />
      </div>
    </div>
  </div>
);

// ==========================================
// 6. メインアプリケーション
// ==========================================
const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [hasScrolled, setHasScrolled] = useState(false);
  
  const { profile, loadingProfile } = useLiff(import.meta.env.VITE_LIFF_ID);
  const { data, errors, updateData, validateStep1, sendToLine, isSending } = useSurveyForm();

  const handleFinalSubmit = async () => {
    const success = await sendToLine();
    if (success) setStep(4);
  };

  return (
    <div className="bg-gray-50 min-h-screen font-sans text-gray-800 pb-6 overflow-x-hidden select-none">
      <header className="bg-white py-3 px-6 text-center border-b border-gray-100 shadow-sm mb-4">
        <h1 className="text-lg font-bold text-gray-900 tracking-tighter">利用登録・規約への同意</h1>
        <p className="text-[10px] leading-tight text-gray-400 mt-1">
          限定クーポン提供のため、ご協力をお願いいたします。
        </p>
      </header>

      <main className="px-4 max-w-md mx-auto">
        <ProgressSteps currentStep={step} />

        {step === 1 && <Step1Survey data={data} setData={updateData} errors={errors} onNext={() => validateStep1() && setStep(2)} />}
        {step === 2 && <Step2Terms data={data} setData={updateData} hasScrolled={hasScrolled} setHasScrolled={setHasScrolled} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <Step3Confirm data={data} profile={profile} loadingProfile={loadingProfile} isSending={isSending} onSubmit={handleFinalSubmit} onBack={() => setStep(2)} />}
        {step === 4 && (
          <div className="animate-in zoom-in duration-500 py-10 px-6 text-center space-y-6 bg-white rounded-3xl shadow-sm border border-gray-100">
            <div className="w-16 h-16 bg-green-100 text-hanshin-green rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900">登録が完了しました！</h2>
            <button type="button" onClick={() => liff.closeWindow()} className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all">画面を閉じる</button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;