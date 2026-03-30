import React, { useState, useEffect } from 'react';
import liff from '@line/liff';

// ==========================================
// 1. 型定義 & 定数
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

// エラーオブジェクトの型を厳格に定義
type SurveyErrors = Partial<Record<keyof SurveyData, string>>;

const GENDER_OPTIONS = ['男性', '女性', '回答しない'];
const AGE_OPTIONS = ['10・20代', '30代', '40代', '50代', '60代以上'];
const PREF_OPTIONS = ['大阪府', '兵庫県', '京都府', '奈良県', '滋賀県', '和歌山県', '関西以外'];

// ==========================================
// 2. 共通ヘルパー (ハプティクス)
// ==========================================
const triggerHaptic = (type: 'light' | 'medium' | 'error'): void => {
  if (typeof window === 'undefined' || !window.navigator.vibrate) return;
  if (type === 'light') window.navigator.vibrate(10);
  if (type === 'medium') window.navigator.vibrate(20);
  if (type === 'error') window.navigator.vibrate([30, 50, 30]);
};

// ==========================================
// 3. 共通パーツ
// ==========================================

const SelectionGroup: React.FC<{
  label: string;
  options: string[];
  selectedValue: string;
  onChange: (val: string) => void;
  error?: string;
  textSizeClass?: string;
}> = ({ label, options, selectedValue, onChange, error, textSizeClass = "" }) => (
  <div className="space-y-3 text-left">
    <div className="flex items-center gap-2 flex-wrap min-h-[24px]">
      <label className="font-bold text-sm">{label}</label>
      <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded">必須</span>
      {error && <span className="text-red-500 text-[11px] font-bold animate-pulse">! {error}</span>}
    </div>
    <div className={`grid grid-cols-2 gap-2 ${textSizeClass}`}>
      {options.map((option, index) => {
        const isLast = index === options.length - 1;
        const isSelected = selectedValue === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onChange(option);
            }}
            className={`py-3 border-2 rounded-xl font-bold transition-all active:scale-95 ${isLast ? 'col-span-2' : ''} ${
              isSelected ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  </div>
);

const PrimaryButton: React.FC<{
  onClick: () => void;
  label: string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}> = ({ onClick, label, disabled = false, loading = false, className = "" }) => (
  <button
    type="button"
    onClick={() => { triggerHaptic('medium'); onClick(); }}
    disabled={disabled || loading}
    className={`w-full py-5 border-2 rounded-xl font-bold text-lg shadow-sm active:scale-95 transition-all ${
      disabled || loading ? 'bg-gray-50 border-gray-100 text-gray-300' : 'bg-white border-hanshin-green text-hanshin-green hover:bg-green-50'
    } ${className}`}
  >
    {loading ? "送信中..." : label}
  </button>
);

// ==========================================
// 4. 各ステップの画面
// ==========================================

const Step1Survey: React.FC<{
  data: SurveyData;
  setData: (patch: Partial<SurveyData>) => void;
  errors: SurveyErrors;
  onNext: () => void;
}> = ({ data, setData, errors, onNext }) => (
  <div className="animate-in fade-in duration-500 space-y-4">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-8">
      <div className="flex items-center gap-2 text-hanshin-green font-bold text-lg">
        <span className="bg-hanshin-green text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
        アンケートにお答えください
      </div>
      <SelectionGroup label="性別" options={GENDER_OPTIONS} selectedValue={data.gender} onChange={(v) => setData({ gender: v })} error={errors.gender} />
      <SelectionGroup label="年代" options={AGE_OPTIONS} selectedValue={data.age} onChange={(v) => setData({ age: v })} error={errors.age} textSizeClass="text-sm" />
      <SelectionGroup label="居住地" options={PREF_OPTIONS} selectedValue={data.pref} onChange={(v) => setData({ pref: v })} error={errors.pref} textSizeClass="text-xs" />
    </div>
    <PrimaryButton label="次へ進む" onClick={onNext} />
  </div>
);

const Step2Terms: React.FC<{
  data: SurveyData;
  setData: (patch: Partial<SurveyData>) => void;
  hasScrolled: boolean;
  setHasScrolled: (s: boolean) => void;
  onNext: () => void;
  onBack: () => void;
}> = ({ data, setData, hasScrolled, setHasScrolled, onNext, onBack }) => (
  <div className="animate-in slide-in-from-right duration-300 space-y-4">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
      <div className="flex items-center gap-2 text-hanshin-green font-bold text-lg">
        <span className="bg-hanshin-green text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
        利用規約の確認
      </div>
      <div className="bg-blue-50 rounded-xl p-4 space-y-4 text-left">
        <p className="text-xs text-blue-800 leading-relaxed font-bold">規約を最後までスクロールして内容をご確認ください。</p>
        <div
          onScroll={(e) => {
            const t = e.currentTarget;
            if (t.scrollHeight - t.scrollTop <= t.clientHeight + 5) setHasScrolled(true);
          }}
          className="h-48 bg-white border border-gray-200 rounded-lg p-4 text-[11px] overflow-y-scroll text-gray-600 leading-relaxed"
        >
          <strong>【利用規約】</strong><br /><br />
          第1条（目的）...本規約は、阪神高速道路株式会社が提供するサービス...<br /><br />
          （以下略）
        </div>
        <label className={`flex items-center justify-center gap-3 py-2 transition-all ${!hasScrolled ? 'opacity-30' : 'opacity-100 cursor-pointer'}`}>
          <input type="checkbox" checked={data.agreed} disabled={!hasScrolled} onChange={(e) => setData({ agreed: e.target.checked })} className="w-6 h-6 rounded accent-hanshin-green" />
          <span className="font-bold text-gray-800">規約に同意する</span>
        </label>
      </div>
    </div>
    <div className="flex gap-3">
      <button type="button" onClick={onBack} className="flex-1 py-4 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold active:scale-95">戻る</button>
      <PrimaryButton label="内容の確認へ進む" onClick={onNext} disabled={!data.agreed} className="flex-[2]" />
    </div>
  </div>
);

const Step3Confirm: React.FC<{
  data: SurveyData;
  profile: UserProfile | null;
  loadingProfile: boolean;
  isSending: boolean;
  onSubmit: () => void;
  onBack: () => void;
}> = ({ data, profile, loadingProfile, isSending, onSubmit, onBack }) => (
  <div className="animate-in slide-in-from-right duration-300 space-y-4">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-8 text-center">
      <h2 className="text-2xl font-bold text-gray-900 tracking-tighter">登録内容の確認</h2>
      
      {loadingProfile ? (
        <div className="flex flex-col items-center gap-3 pb-6 border-b border-gray-100 animate-pulse">
          <div className="w-20 h-20 bg-gray-200 rounded-full" />
          <div className="h-6 w-32 bg-gray-100 rounded" />
        </div>
      ) : profile && (
        <div className="flex flex-col items-center gap-3 pb-6 border-b border-gray-100">
          <img src={profile.pictureUrl} className="w-20 h-20 rounded-full border-4 border-green-50 shadow-md" alt="profile" />
          <p className="font-bold text-lg text-gray-800">{profile.displayName} 様</p>
        </div>
      )}

      <div className="space-y-5 text-sm">
        {(['gender', 'age', 'pref'] as const).map((key) => {
          const labels: Record<string, string> = { gender: '性別', age: '年代', pref: '居住地' };
          return (
            <div key={key} className="flex justify-between items-center text-left">
              <span className="text-gray-400 font-bold">{labels[key]}</span>
              <span className="font-bold text-gray-800 bg-gray-50 px-3 py-1 rounded-lg">{data[key]}</span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-3 pt-4">
        <button type="button" onClick={onBack} className="flex-1 py-4 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold active:scale-95">戻る</button>
        <PrimaryButton label="この内容で登録する" onClick={onSubmit} loading={isSending} className="flex-[2]" />
      </div>
    </div>
  </div>
);

// ==========================================
// 5. メインアプリケーション
// ==========================================
const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [data, setData] = useState<SurveyData>(() => {
    const saved = localStorage.getItem('hs_survey_data');
    return saved ? (JSON.parse(saved) as SurveyData) : { gender: '', age: '', pref: '', agreed: false };
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [errors, setErrors] = useState<SurveyErrors>({});
  const [hasScrolled, setHasScrolled] = useState(false);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    liff.init({ liffId: import.meta.env.VITE_LIFF_ID }).then(() => {
      if (liff.isLoggedIn()) {
        liff.getProfile().then(p => {
          setProfile(p as UserProfile);
          setLoadingProfile(false);
        });
      } else {
        setLoadingProfile(false);
      }
    }).catch(console.error);
  }, []);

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

  const handleSubmit = async (): Promise<void> => {
    setIsSending(true);
    try {
      await liff.sendMessages([{ type: 'text', text: `【利用登録】\n性別: ${data.gender}\n年代: ${data.age}\n居住地: ${data.pref}` }]);
      localStorage.removeItem('hs_survey_data');
      setStep(4);
    } catch {
      alert("送信に失敗しました。LINEアプリ内で操作してください。");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen font-sans text-gray-800 pb-10 overflow-x-hidden select-none">
      {step < 4 && (
        <div className="fixed top-0 left-0 w-full h-1 bg-gray-100 z-50">
          <div className="h-full bg-hanshin-green transition-all duration-500 ease-out" style={{ width: `${(step / 3) * 100}%` }} />
        </div>
      )}

      <header className="bg-white px-6 py-6 text-center border-b border-gray-100 shadow-sm mb-4">
        <h1 className="text-xl font-bold text-gray-900 mb-2 tracking-tighter">利用登録・規約への同意</h1>
        <p className="text-[11px] leading-relaxed text-gray-400 font-medium">
          {step <= 3 ? `Step ${step} of 3 ― 回答は30秒で完了します` : "登録完了"}
        </p>
      </header>

      <main className="px-4 max-w-md mx-auto">
        {step === 1 && <Step1Survey data={data} setData={updateData} errors={errors} onNext={() => validateStep1() && setStep(2)} />}
        {step === 2 && <Step2Terms data={data} setData={updateData} hasScrolled={hasScrolled} setHasScrolled={setHasScrolled} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <Step3Confirm data={data} profile={profile} loadingProfile={loadingProfile} isSending={isSending} onSubmit={handleSubmit} onBack={() => setStep(2)} />}
        {step === 4 && (
          <div className="animate-in zoom-in duration-500 py-12 px-6 text-center space-y-6 bg-white rounded-3xl shadow-sm border border-gray-100">
            <div className="w-20 h-20 bg-green-100 text-hanshin-green rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">登録が完了しました！</h2>
            <p className="text-gray-500 text-sm leading-relaxed">公式アカウントからお得なクーポンをお届けします。</p>
            <button type="button" onClick={() => liff.closeWindow()} className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all">画面を閉じる</button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;