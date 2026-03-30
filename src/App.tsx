import React, { useState, useEffect } from 'react';
import liff from '@line/liff';

// 1. 型定義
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

const App: React.FC = () => {
  // 2. ステート管理
  const [step, setStep] = useState<1 | 2>(1);
  const [data, setData] = useState<SurveyData>({
    gender: '',
    age: '',
    pref: '',
    agreed: false
  });
  const [isLiffInit, setIsLiffInit] = useState(false);
  const [hasOpenedTerms, setHasOpenedTerms] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null); // プロフィール用

  // 3. LIFF初期化 & プロフィール取得
  useEffect(() => {
    const liffId = import.meta.env.VITE_LIFF_ID;
    liff.init({ liffId })
      .then(() => {
        setIsLiffInit(true);
        // ログイン済みならプロフィールを取得
        if (liff.isLoggedIn()) {
          liff.getProfile().then(setProfile);
        } else {
          // 開発環境用のフォールバック（実機では不要だがエラー防止）
          liff.login();
        }
      })
      .catch((err: Error) => {
        console.error("LIFF Init failed", err);
      });
  }, []);

  // 4. ハンドラ関数
  const openTerms = () => {
    const url = 'https://www.hanshin-exp.co.jp/drivers/kiyaku/';
    liff.openWindow({ url, external: true });
    setHasOpenedTerms(true); 
  };

  const handleNext = () => {
    if (!data.gender || !data.age || !data.pref) {
      alert("すべての項目を入力してください");
      return;
    }
    if (!data.agreed) {
      alert("利用規約に同意してください");
      return;
    }
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!isLiffInit) {
      alert("LIFFの初期化を待ってください");
      return;
    }

    try {
      await liff.sendMessages([{
        type: 'text',
        text: `【アンケート回答】\n性別: ${data.gender}\n年代: ${data.age}\n居住地: ${data.pref}`
      }]);
      liff.closeWindow();
    } catch (error) {
      alert("送信に失敗しました。LINEアプリ内で実行してください。");
      console.error(error);
    }
  };

  // 6. UD意識：選択ボタンコンポーネント（内部利用）
  const SelectButton: React.FC<{ 
    label: string; 
    selected: boolean; 
    onClick: () => void; 
    cols?: number 
  }> = ({ label, selected, onClick, cols = 2 }) => (
    <button 
      onClick={onClick}
      className={`py-4 px-3 rounded-2xl border-2 font-bold transition-all active:scale-95 text-center flex items-center justify-center ${
        selected 
          ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' 
          : 'border-gray-100 bg-gray-50 text-gray-400 hover:bg-gray-100'
      } ${cols === 3 ? 'text-sm' : 'text-base'}`}
    >
      {label}
    </button>
  );

  // 7. 描画 (JSX)
  return (
    <div className="p-5 max-w-lg mx-auto font-sans bg-white min-h-screen text-gray-900 antialiased pb-10">
      
      {/* ヘッダー・プログレスバー */}
      <header className="mb-8">
        <div className="flex justify-between text-xs text-gray-300 font-bold mb-1.5 uppercase tracking-widest">
          <span>{step === 1 ? 'Survey' : 'Confirm'}</span>
          <span>Step {step} / 2</span>
        </div>
        <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-hanshin-green transition-all duration-500 ease-out"
            style={{ width: `${(step / 2) * 100}%` }}
          />
        </div>
      </header>

      {/* STEP 1: アンケート & 同意画面 */}
      {step === 1 && (
        <section className="space-y-8 animate-in fade-in duration-500">
          
          {/* 追加：プロフィール & 案内文言 */}
          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-6 shadow-inner space-y-5">
            {profile && (
              <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
                {profile.pictureUrl && (
                  <img 
                    src={profile.pictureUrl} 
                    alt="User" 
                    className="w-14 h-14 rounded-full border-2 border-white shadow"
                  />
                )}
                <div>
                  <p className="text-xs text-gray-400">Welcome,</p>
                  <p className="text-xl font-black text-gray-950">{profile.displayName} 様</p>
                </div>
              </div>
            )}
            <div className="text-sm text-gray-700 leading-relaxed">
              <p className="font-bold text-gray-950 mb-2">日頃より阪神高速をご利用いただき、誠にありがとうございます。</p>
              <p>サービス向上のため、アンケート（1分程度）へのご協力をお願いいたします。</p>
            </div>
          </div>

          <h2 className="text-3xl font-black text-gray-950 tracking-tighter border-l-8 border-hanshin-green pl-4">アンケート</h2>
          
          <div className="space-y-8">
            {/* UD：性別選択（大きなボタン） */}
            <div>
              <label className="block text-sm font-bold text-gray-500 mb-3uppercase tracking-wider">性別</label>
              <div className="grid grid-cols-3 gap-2.5">
                {['男性', '女性', '他'].map(g => (
                  <SelectButton 
                    key={g} 
                    label={g} 
                    selected={data.gender === g} 
                    onClick={() => setData({ ...data, gender: g })}
                    cols={3}
                  />
                ))}
              </div>
            </div>

            {/* UD：年代選択（セレクトからボタンへ変更） */}
            <div>
              <label className="block text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">年代</label>
              <div className="grid grid-cols-2 gap-2.5">
                {['20代', '30代', '40代', '50代以上'].map(a => (
                  <SelectButton 
                    key={a} 
                    label={a} 
                    selected={data.age === a} 
                    onClick={() => setData({ ...data, age: a })}
                  />
                ))}
              </div>
            </div>

            {/* UD：居住地選択（ボタンへ変更、項目をUD用に最適化） */}
            <div>
              <label className="block text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">居住地</label>
              <div className="grid grid-cols-2 gap-2.5">
                {['大阪府', '兵庫県', '京都府', '奈良県', '滋賀県', '和歌山県', 'その他'].map(p => (
                  <SelectButton 
                    key={p} 
                    label={p} 
                    selected={data.pref === p} 
                    onClick={() => setData({ ...data, pref: p })}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 規約同意セクション */}
          <div className="pt-8 border-t border-gray-100 space-y-4 pb-24">
            <button 
              onClick={openTerms}
              className="w-full py-4 bg-blue-50 text-blue-600 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-blue-100 transition-colors"
            >
              利用規約を表示する
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
            </button>

            <label className={`flex items-center space-x-3 p-4 rounded-xl border-2 transition-all duration-300 ${
              !hasOpenedTerms ? 'opacity-40 grayscale bg-gray-50 border-transparent cursor-not-allowed' : 'bg-white border-gray-100 cursor-pointer hover:border-hanshin-green'
            }`}>
              <input 
                type="checkbox" 
                disabled={!hasOpenedTerms}
                checked={data.agreed} 
                onChange={(e) => setData({ ...data, agreed: e.target.checked })}
                className="w-7 h-7 rounded border-gray-300 text-hanshin-green focus:ring-hanshin-green transition-all"
              />
              <span className="text-base font-bold text-gray-900">利用規約に同意する</span>
            </label>
            {!hasOpenedTerms && (
              <p className="text-[11px] text-red-500 text-center font-bold animate-pulse px-2">
                ※規約確認後にチェック可能になります
              </p>
            )}
          </div>

          {/* 下部固定ナビゲーション */}
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur-sm border-t border-gray-100 shadow-lg">
            <button 
              onClick={handleNext} 
              className="w-full max-w-lg mx-auto py-5 bg-gray-950 text-white rounded-2xl font-bold text-lg active:scale-95 transition-all hover:bg-black flex items-center justify-center gap-2"
            >
              確認画面へ
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: 最終確認画面 */}
      {step === 2 && (
        <section className="space-y-8 animate-in slide-in-from-right-4 duration-500">
          <h2 className="text-3xl font-black text-gray-950 tracking-tighter border-l-8 border-hanshin-green pl-4">内容確認</h2>
          
          <div className="bg-gray-50 rounded-2xl p-6 space-y-6 border border-gray-100 shadow-inner">
            <div className="flex justify-between items-center border-b border-gray-200 pb-5">
              <span className="text-gray-400 text-sm font-bold uppercase tracking-wider">性別</span>
              <span className="text-xl font-extrabold text-gray-950">{data.gender}</span>
            </div>
            <div className="flex justify-between items-center border-b border-gray-200 pb-5">
              <span className="text-gray-400 text-sm font-bold uppercase tracking-wider">年代</span>
              <span className="text-xl font-extrabold text-gray-950">{data.age}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm font-bold uppercase tracking-wider">居住地</span>
              <span className="text-xl font-extrabold text-gray-950">{data.pref}</span>
            </div>
          </div>

          <div className="flex gap-4 pt-8">
            <button 
              onClick={() => setStep(1)} 
              className="flex-1 py-5 bg-white border-2 border-gray-100 text-gray-400 rounded-2xl font-bold hover:bg-gray-100 hover:border-gray-200 transition-colors active:scale-95"
            >
              戻る
            </button>
            
            {/* 送信ボタン（白基調を維持） */}
            <button 
              onClick={handleSubmit} 
              disabled={!isLiffInit}
              className={`flex-[2] py-5 rounded-2xl font-bold text-lg shadow-md active:scale-95 transition-all border-2 ${
                isLiffInit 
                  ? 'bg-white border-hanshin-green text-hanshin-green hover:bg-green-50' 
                  : 'bg-gray-100 border-gray-200 text-gray-300 cursor-not-allowed'
              }`}
            >
              この内容で送信
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default App;