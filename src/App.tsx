import React, { useState, useEffect } from 'react';
import liff from '@line/liff';

// ==========================================
// 1. 型定義 & 定数 (Approach 3: データの分離)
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

const GENDER_OPTIONS = ['男性', '女性', '回答しない'];
const AGE_OPTIONS = ['10・20代', '30代', '40代', '50代', '60代以上'];
const PREF_OPTIONS = ['大阪府', '兵庫県', '京都府', '奈良県', '滋賀県', '和歌山県', '関西以外'];

// ==========================================
// 2. 共通パーツ (Approach 1: UIのコンポーネント化)
// ==========================================

// 選択ボタンのグループ（性別・年代・居住地で共通利用）
const SelectionGroup: React.FC<{
  label: string;
  options: string[];
  selectedValue: string;
  onChange: (val: string) => void;
  error?: string;
  textSizeClass?: string;
}> = ({ label, options, selectedValue, onChange, error, textSizeClass = "" }) => (
  <div className="space-y-3 text-left">
    <div className="flex items-center gap-2">
      <label className="font-bold text-sm">{label}</label>
      <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded">必須</span>
    </div>
    <div className={`grid grid-cols-2 gap-2 ${textSizeClass}`}>
      {options.map((option, index) => {
        const isLast = index === options.length - 1;
        const isSelected = selectedValue === option;
        return (
          <button
            key={option}
            onClick={() => onChange(option)}
            className={`py-3 border-2 rounded-xl font-bold transition-all ${isLast ? 'col-span-2' : ''} ${
              isSelected ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
    {error && <p className="text-red-500 text-[10px] font-bold">！{error}</p>}
  </div>
);

// 下部のプライマリボタン（白背景・緑枠・緑文字）
const PrimaryButton: React.FC<{
  onClick: () => void;
  label: string;
  disabled?: boolean;
  className?: string;
}> = ({ onClick, label, disabled = false, className = "" }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`w-full py-5 border-2 rounded-xl font-bold text-lg shadow-sm active:scale-95 transition-all ${
      disabled ? 'bg-gray-100 border-gray-200 text-gray-300' : 'bg-white border-hanshin-green text-hanshin-green hover:bg-green-50'
    } ${className}`}
  >
    {label}
  </button>
);

// ==========================================
// 3. 各ステップの画面 (Approach 2: 画面分割)
// ==========================================

// --- STEP 1: アンケート ---
const Step1Survey: React.FC<{
  data: SurveyData;
  setData: (d: SurveyData) => void;
  errors: any;
  onNext: () => void;
}> = ({ data, setData, errors, onNext }) => (
  <div className="animate-in fade-in duration-500 space-y-4">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-8">
      <div className="flex items-center gap-2 text-hanshin-green font-bold text-lg">
        <span className="bg-hanshin-green text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
        アンケートにお答えください
      </div>
      <SelectionGroup label="性別" options={GENDER_OPTIONS} selectedValue={data.gender} onChange={(v) => setData({ ...data, gender: v })} error={errors.gender} />
      <SelectionGroup label="年代" options={AGE_OPTIONS} selectedValue={data.age} onChange={(v) => setData({ ...data, age: v })} error={errors.age} textSizeClass="text-sm" />
      <SelectionGroup label="居住地" options={PREF_OPTIONS} selectedValue={data.pref} onChange={(v) => setData({ ...data, pref: v })} error={errors.pref} textSizeClass="text-xs" />
    </div>
    <PrimaryButton label="次へ進む" onClick={onNext} />
  </div>
);

// --- STEP 2: 規約同意 ---
const Step2Terms: React.FC<{
  data: SurveyData;
  setData: (d: SurveyData) => void;
  hasScrolled: boolean;
  setHasScrolled: (s: boolean) => void;
  errors: any;
  onNext: () => void;
  onBack: () => void;
}> = ({ data, setData, hasScrolled, setHasScrolled, errors, onNext, onBack }) => (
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
          <strong>第1条（目的）</strong><br />本規約は、阪神高速道路株式会社が提供する本サービスの利用条件を定めるものです。<br /><br />
          <strong>第2条（個人情報の取扱い）</strong><br />取得したデータは厳重に管理し、法令に基づく場合を除き、第三者への提供は行いません。<br /><br />
          <strong>第3条（サービスの停止）</strong><br />当社は事前の通知なくサービスを停止することがあります。<br /><br />
          （...中略...）<br /><br />
          <strong>第10条（同意）</strong><br />内容を確認しました。
        </div>
        <label className={`flex items-center justify-center gap-3 py-2 transition-opacity ${!hasScrolled ? 'opacity-30' : 'opacity-100 cursor-pointer'}`}>
          <input type="checkbox" checked={data.agreed} disabled={!hasScrolled} onChange={(e) => setData({ ...data, agreed: e.target.checked })} className="w-6 h-6 rounded accent-hanshin-green" />
          <span className="font-bold text-gray-800">規約に同意する</span>
        </label>
      </div>
      {errors.agreed && <p className="text-red-500 text-xs text-center font-bold animate-pulse">！{errors.agreed}</p>}
    </div>
    <div className="flex gap-3">
      <button onClick={onBack} className="flex-1 py-4 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold active:scale-95">戻る</button>
      <PrimaryButton label="内容の確認へ進む" onClick={onNext} disabled={!data.agreed} className="flex-[2]" />
    </div>
  </div>
);

// --- STEP 3: 最終確認 ---
const Step3Confirm: React.FC<{
  data: SurveyData;
  profile: UserProfile | null;
  onSubmit: () => void;
  onBack: () => void;
}> = ({ data, profile, onSubmit, onBack }) => (
  <div className="animate-in slide-in-from-right duration-300 space-y-4">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-8">
      <h2 className="text-2xl font-bold text-center text-gray-900 tracking-tighter">登録内容の確認</h2>
      {profile && (
        <div className="flex flex-col items-center gap-3 pb-6 border-b border-gray-100">
          <img src={profile.pictureUrl} className="w-20 h-20 rounded-full border-4 border-green-50 shadow-md" alt="profile" />
          <p className="font-bold text-lg text-gray-800">{profile.displayName} 様</p>
        </div>
      )}
      <div className="space-y-5 text-sm">
        {[ { l: '性別', v: data.gender }, { l: '年代', v: data.age }, { l: '居住地', v: data.pref } ].map((item) => (
          <div key={item.l} className="flex justify-between items-center text-left">
            <span className="text-gray-400 font-bold">{item.l}</span>
            <span className="font-bold text-gray-800 bg-gray-50 px-3 py-1 rounded-lg">{item.v}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-3 pt-4">
        <button onClick={onBack} className="flex-1 py-4 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold active:scale-95">戻る</button>
        <PrimaryButton label="この内容で登録する" onClick={onSubmit} className="flex-[2]" />
      </div>
    </div>
  </div>
);

// ==========================================
// 4. メインアプリケーション (Controller)
// ==========================================
const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [data, setData] = useState<SurveyData>({ gender: '', age: '', pref: '', agreed: false });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    liff.init({ liffId: import.meta.env.VITE_LIFF_ID }).then(() => {
      if (liff.isLoggedIn()) liff.getProfile().then(setProfile);
    }).catch(console.error);
  }, []);

  const validateStep1 = () => {
    const e: { [key: string]: string } = {};
    if (!data.gender) e.gender = '性別を選択してください';
    if (!data.age) e.age = '年代を選択してください';
    if (!data.pref) e.pref = '居住地を選択してください';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    try {
      await liff.sendMessages([{ type: 'text', text: `【利用登録】\n性別: ${data.gender}\n年代: ${data.age}\n居住地: ${data.pref}` }]);
      liff.closeWindow();
    } catch { alert("LINEアプリ内で送信してください。"); }
  };

  return (
    <div className="bg-gray-50 min-h-screen font-sans text-gray-800 pb-10 overflow-x-hidden">
      <div className="bg-white px-6 py-6 text-center border-b border-gray-100 shadow-sm mb-4">
        <h1 className="text-xl font-bold text-gray-900 mb-2 tracking-tighter">利用登録・規約への同意</h1>
        <p className="text-[12px] leading-relaxed text-gray-500">阪神高速道路の限定クーポンをお届けするため、プロフィールの入力と規約への同意をお願いいたします。</p>
      </div>

      <main className="px-4 max-w-md mx-auto">
        {step === 1 && <Step1Survey data={data} setData={setData} errors={errors} onNext={() => validateStep1() && setStep(2)} />}
        {step === 2 && <Step2Terms data={data} setData={setData} hasScrolled={hasScrolled} setHasScrolled={setHasScrolled} errors={errors} onNext={() => data.agreed && setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <Step3Confirm data={data} profile={profile} onSubmit={handleSubmit} onBack={() => setStep(2)} />}
      </main>
    </div>
  );
};

export default App;