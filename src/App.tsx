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
// 3. 共通ヘルパー & パーツ (変更なし)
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
  <div className="space-y-3 text-left">
    <div className="flex items-center gap-2 flex-wrap">
      <label className="font-bold text-base text-gray-900">{label}</label>
      <span className="bg-red-600 text-white text-[11px] px-2 py-0.5 rounded font-black">必須</span>
      {error && <span className="text-red-600 text-[12px] font-bold animate-pulse">※{error}を選択してください</span>}
    </div>
    <div className={`grid grid-cols-2 gap-2 ${textSizeClass}`}>
      {options.map((option, index) => {
        const isSelected = selectedValue === option;
        return (
          <button key={option} type="button" onClick={() => { triggerHaptic('light'); onChange(option); }}
            className={`py-4 border-2 rounded-xl font-bold transition-all active:scale-95 ${index === options.length - 1 ? 'col-span-2' : ''} ${
              isSelected ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-md scale-[1.02]' : 'border-gray-200 bg-white text-gray-500'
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
    className={`w-full py-5 border-2 rounded-2xl font-black text-xl shadow-lg active:scale-95 transition-all ${
      disabled || loading ? 'bg-gray-100 border-gray-200 text-gray-400' : 'bg-white border-hanshin-green text-hanshin-green hover:bg-green-50'
    } ${className}`}>
    {loading ? "送信中..." : label}
  </button>
);

// ==========================================
// 4. プログレスインジケーター (配色: 現在=赤, その他=濃グレー)
// ==========================================
const ProgressSteps: React.FC<{ currentStep: 1 | 2 | 3 | 4 }> = ({ currentStep }) => {
  if (currentStep === 4) return null;

  const steps = [
    { id: 1, label: 'アンケート' },
    { id: 2, label: '利用規約' },
    { id: 3, label: '内容確認' },
  ];

  return (
    <div className="w-full py-4 mb-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between relative max-w-xs mx-auto">
        {/* 背景ライン */}
        <div className="absolute top-5 left-0 right-0 h-1 bg-gray-300 z-0" />
        
        {steps.map((step) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;
          
          return (
            <div key={step.id} className="flex flex-col items-center flex-1 relative z-20">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${
                  isActive ? 'bg-red-600 border-red-100 text-white scale-110 shadow-md' :
                  isCompleted ? 'bg-gray-600 border-gray-600 text-white' :
                  'bg-white border-gray-300 text-gray-400'
                }`}
              >
                {isCompleted ? (
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
                ) : (
                  <span className="text-lg font-black">{step.id}</span>
                )}
              </div>
              <span className={`text-[11px] mt-2 font-black transition-colors ${
                isActive ? 'text-red-600 scale-110' : 'text-gray-600'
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
// 5. 各ステップの画面
// ==========================================

const Step1Survey: React.FC<{ data: SurveyData; setData: (p: Partial<SurveyData>) => void; errors: SurveyErrors; onNext: () => void; }> = ({ data, setData, errors, onNext }) => (
  <div className="animate-in fade-in duration-500 space-y-5">
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-8">
      <h2 className="text-xl font-black text-gray-900 border-l-8 border-red-600 pl-3 mb-2">1. お客様について</h2>
      <SelectionGroup label="性別" options={GENDER_OPTIONS} selectedValue={data.gender} onChange={(v) => setData({ gender: v })} error={errors.gender} />
      <SelectionGroup label="年代" options={AGE_OPTIONS} selectedValue={data.age} onChange={(v) => setData({ age: v })} error={errors.age} />
      <SelectionGroup label="お住まいの地域" options={PREF_OPTIONS} selectedValue={data.pref} onChange={(v) => setData({ pref: v })} error={errors.pref} textSizeClass="text-sm" />
    </div>
    <PrimaryButton label="規約の確認へ進む" onClick={onNext} />
  </div>
);

const Step2Terms: React.FC<{ data: SurveyData; setData: (p: Partial<SurveyData>) => void; hasScrolled: boolean; setHasScrolled: (s: boolean) => void; onNext: () => void; onBack: () => void; }> = ({ data, setData, hasScrolled, setHasScrolled, onNext, onBack }) => (
  <div className="animate-in slide-in-from-right duration-300 space-y-5">
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-6">
      <h2 className="text-xl font-black text-gray-900 border-l-8 border-red-600 pl-3">2. 利用規約の同意</h2>
      <div className="bg-blue-50 rounded-2xl p-4 space-y-4 border border-blue-100">
        <p className="text-sm text-blue-900 leading-snug font-bold">
          <span className="text-lg mr-1">⚠️</span>
          文章を一番下まで読み進めると、同意のチェックができるようになります。
        </p>
        <div 
          onScroll={(e) => { 
            const t = e.currentTarget; 
            // 判定を緩く(25px)修正
            if (t.scrollHeight - t.scrollTop <= t.clientHeight + 25) {
              setHasScrolled(true);
            }
          }}
          className="h-64 bg-white border-2 border-gray-300 rounded-xl p-4 text-[13px] overflow-y-scroll text-gray-700 leading-relaxed shadow-inner touch-pan-y"
        >
          <strong>【重要：利用規約】</strong><br /><br />
          第1条（目的）<br />
          本規約は、阪神高速道路株式会社が提供するサービスについて規定するものです。<br /><br />
          第2条（個人情報の取扱い）<br />
          入力いただいた情報は、限定クーポンの配信および利便性向上のためにのみ利用します。法令を遵守し、適切に管理いたします。<br /><br />
          第3条（禁止事項）<br />
          他人の情報の使用や不正なアクセスを禁止します。<br /><br />
          （以下、規約本文が続きます...）<br /><br />
          本サービスをご利用いただくには、本規約への同意が必須となります。内容をご確認の上、チェックを入れてください。<br /><br />
          ---<br /><br />
          <strong>一番下までお読みいただきありがとうございます。これでチェックが可能になりました。</strong>
        </div>
        <label className={`flex items-center justify-center gap-4 py-3 px-4 rounded-xl transition-all border-2 ${
          !hasScrolled ? 'opacity-40 border-transparent bg-gray-100' : 
          data.agreed ? 'bg-green-100 border-hanshin-green' : 'bg-white border-red-400 shadow-md animate-pulse'
        }`}>
          <input type="checkbox" checked={data.agreed} disabled={!hasScrolled} onChange={(e) => setData({ agreed: e.target.checked })} className="w-8 h-8 rounded accent-hanshin-green" />
          <span className="font-black text-gray-900 text-lg">規約に同意する</span>
        </label>
      </div>
    </div>
    <div className="flex gap-4">
      <button type="button" onClick={onBack} className="flex-1 py-5 bg-white border-2 border-gray-200 text-gray-500 rounded-2xl font-bold active:scale-95 text-lg">戻る</button>
      <PrimaryButton label="最終確認へ進む" onClick={onNext} disabled={!data.agreed} className="flex-[2]" />
    </div>
  </div>
);

const Step3Confirm: React.FC<{ data: SurveyData; profile: UserProfile | null; loadingProfile: boolean; isSending: boolean; onSubmit: () => void; onBack: () => void; }> = ({ data, profile, loadingProfile, isSending, onSubmit, onBack }) => (
  <div className="animate-in slide-in-from-right duration-300 space-y-5">
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 space-y-8 text-center">
      <h2 className="text-xl font-black text-gray-900 border-l-8 border-red-600 pl-3 text-left">3. 登録内容の最終確認</h2>
      
      {loadingProfile ? (
        <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 animate-pulse">
          <div className="w-16 h-16 bg-gray-200 rounded-full" />
          <div className="space-y-2 text-left flex-1">
            <div className="h-3 w-12 bg-gray-200 rounded" />
            <div className="h-5 w-24 bg-gray-200 rounded" />
          </div>
        </div>
      ) : profile && (
        <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
          <img src={profile.pictureUrl} className="w-16 h-16 rounded-full border-2 border-white shadow-sm" alt="profile" />
          <div className="text-left">
            <p className="text-xs text-gray-400 font-bold">LINE名</p>
            <p className="font-black text-lg text-gray-800">{profile.displayName}</p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {[
          { label: '性別', val: data.gender },
          { label: '年代', val: data.age },
          { label: 'お住まい', val: data.pref }
        ].map(item => (
          <div key={item.label} className="flex justify-between items-center border-b border-gray-100 pb-3">
            <span className="text-gray-500 font-bold">{item.label}</span>
            <span className="font-black text-gray-900 text-lg">{item.val}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-4 pt-4">
        <button type="button" onClick={onBack} className="flex-1 py-5 bg-white border-2 border-gray-200 text-gray-500 rounded-2xl font-bold active:scale-95 text-lg">戻る</button>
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
    <div className="bg-gray-50 min-h-screen font-sans text-gray-900 pb-12 overflow-x-hidden select-none">
      
      <header className="bg-white pt-8 pb-8 px-8 text-center border-b border-gray-100 shadow-sm mb-4">
        <h1 className="text-2xl font-black text-gray-900 mb-3 tracking-tighter">利用登録・規約への同意</h1>
        <p className="text-[13px] leading-relaxed text-gray-500 font-bold">
          本サービスをご利用いただきありがとうございます。<br />阪神高速道路の走行実績に応じた限定クーポンをお届けするため、<br />プロフィールの入力と利用規約への同意をお願いいたします。
        </p>
      </header>

      <main className="px-5 max-w-md mx-auto">
        <ProgressSteps currentStep={step} />

        {step === 1 && <Step1Survey data={data} setData={updateData} errors={errors} onNext={() => validateStep1() && setStep(2)} />}
        {step === 2 && <Step2Terms data={data} setData={updateData} hasScrolled={hasScrolled} setHasScrolled={setHasScrolled} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <Step3Confirm data={data} profile={profile} loadingProfile={loadingProfile} isSending={isSending} onSubmit={handleFinalSubmit} onBack={() => setStep(2)} />}
        {step === 4 && (
          <div className="animate-in zoom-in duration-500 py-16 px-6 text-center space-y-8 bg-white rounded-[40px] shadow-xl border border-gray-100 mt-6">
            <div className="w-24 h-24 bg-green-100 text-hanshin-green rounded-full flex items-center justify-center mx-auto animate-bounce border-4 border-white shadow-md">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
            </div>
            <div className="space-y-3">
              <h2 className="text-3xl font-black text-gray-900">登録完了！</h2>
              <p className="text-gray-500 font-bold leading-relaxed px-4">ご協力ありがとうございました。<br />画面を閉じてサービスをお楽しみください。</p>
            </div>
            <button type="button" onClick={() => liff.closeWindow()} className="w-full py-5 bg-gray-900 text-white rounded-2xl font-black text-xl shadow-2xl active:scale-95 transition-all">画面を閉じる</button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;