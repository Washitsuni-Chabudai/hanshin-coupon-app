import React, { useState, useEffect } from 'react';
import liff from '@line/liff';

// 型定義（維持）
interface SurveyData {
  gender: string;
  age: string;
  agreed: boolean;
}

interface UserProfile {
  displayName: string;
  pictureUrl?: string;
}

const App: React.FC = () => {
  // ステート（維持）
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [data, setData] = useState<SurveyData>({
    gender: '',
    age: '',
    agreed: false
  });
  const [isLiffInit, setIsLiffInit] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // LIFF初期化 & プロフィール取得（維持）
  useEffect(() => {
    const liffId = import.meta.env.VITE_LIFF_ID;
    liff.init({ liffId })
      .then(() => {
        setIsLiffInit(true);
        if (liff.isLoggedIn()) {
          liff.getProfile().then(setProfile);
        } else {
          liff.login(); 
        }
      })
      .catch((err: Error) => console.error("LIFF Init failed", err));
  }, []);

  // ハンドラ（型安全に修正済み）
  const handleNext = () => {
    if (step === 1) {
      if (!data.gender) return alert("性別を選択してください");
      setStep(2);
    } else if (step === 2) {
      if (!data.age) return alert("年代を選択してください");
      setStep(3);
    }
  };

  const handleSubmit = async () => {
    if (!data.agreed) return alert("規約への同意が必要です");
    if (!isLiffInit) return alert("LIFFの初期化を待ってください");

    try {
      // LINEトーク画面へのメッセージ送信（機能維持）
      await liff.sendMessages([{
        type: 'text',
        text: `【アンケート回答】\n性別: ${data.gender}\n年代: ${data.age}`
      }]);
      liff.closeWindow();
    } catch (error) {
      alert("送信に失敗しました。LINEアプリ内で実行してください。");
    }
  };

  // --- 見た目（ここから元の「パターン3」デザインへ差し戻し） ---
  return (
    <div className="p-5 max-w-lg mx-auto font-sans antialiased text-gray-900">
      
      {/* 元のヘッダー：STEP 1 / 3 とプログレスバー */}
      <header className="mb-8 text-center">
        <div className="text-xs text-gray-500 tracking-wider">STEP {step} / 3</div>
        <div className="h-1 bg-gray-100 mt-2 rounded-full overflow-hidden">
          <div 
            className="h-full bg-hanshin-green transition-all duration-300 ease-out rounded-full"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </header>

      {/* STEP 1: 性別 */}
      {step === 1 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950">性別を教えてください</h2>
          <div className="grid grid-cols-1 gap-3">
            {['男性', '女性', '回答しない'].map(g => (
              <button 
                key={g}
                onClick={() => setData({ ...data, gender: g })}
                className={`w-full py-4 px-6 text-left border-2 rounded-xl font-semibold transition-all duration-150 active:scale-[0.98] ${
                  data.gender === g 
                    ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-inner' 
                    : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-800'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <button onClick={handleNext} className="w-full py-4 bg-gray-950 text-white rounded-xl font-bold text-lg mt-10 hover:bg-gray-800 active:scale-95 transition-all shadow-md">
            次へ進む
          </button>
        </section>
      )}

      {/* STEP 2: 年代 */}
      {step === 2 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950">年代を選択してください</h2>
          <div className="relative">
            <select 
              value={data.age} 
              onChange={(e) => setData({ ...data, age: e.target.value })}
              className="w-full p-4 border-2 border-gray-200 rounded-xl bg-white text-lg font-medium focus:border-hanshin-green focus:ring-2 focus:ring-green-100 appearance-none text-gray-900"
            >
              <option value="">選択してください</option>
              {['20代', '30代', '40代', '50代以上'].map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            {/* カスタム矢印アイコン */}
            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-gray-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
          </div>
          <button onClick={handleNext} className="w-full py-4 bg-gray-950 text-white rounded-xl font-bold text-lg mt-10 hover:bg-gray-800 active:scale-95 transition-all shadow-md">
            次へ進む
          </button>
        </section>
      )}

      {/* STEP 3: 最終確認（元のプレーンな確認画面へ） */}
      {step === 3 && (
        <section className="space-y-8">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950">最終確認</h2>
          
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <p className="text-sm text-gray-600">以下の内容で登録します。</p>
            <div className="border-t border-gray-100 pt-4 space-y-2">
              <p className="text-gray-800"><span className="font-medium text-gray-500 mr-2">性別:</span> {data.gender}</p>
              <p className="text-gray-800"><span className="font-medium text-gray-500 mr-2">年代:</span> {data.age}</p>
            </div>
          </div>

          <label className="flex items-center space-x-3 cursor-pointer p-1">
            <input 
              type="checkbox" 
              checked={data.agreed} 
              onChange={(e) => setData({ ...data, agreed: e.target.checked })} 
              className="w-5 h-5 rounded border-gray-300 text-hanshin-green focus:ring-hanshin-green"
            />
            <span className="text-gray-700 font-medium">利用規約に同意する</span>
          </label>
          
          <button 
            onClick={handleSubmit} 
            disabled={!data.agreed}
            className={`w-full py-4 rounded-xl font-bold text-lg mt-10 transition-all shadow-md ${
              data.agreed 
                ? 'bg-hanshin-green text-white hover:bg-green-700 active:scale-95' 
                : 'bg-gray-200 text-gray-500 cursor-not-allowed'
            }`}
          >
            登録を完了する
          </button>
        </section>
      )}
    </div>
  );
};

export default App;