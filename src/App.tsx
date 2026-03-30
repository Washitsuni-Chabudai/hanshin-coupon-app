import React, { useState, useEffect } from 'react';
import liff from '@line/liff';

// 型定義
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
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [data, setData] = useState<SurveyData>({ gender: '', age: '', pref: '', agreed: false });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [hasScrolledTerms, setHasScrolledTerms] = useState(false);

  useEffect(() => {
    liff.init({ liffId: import.meta.env.VITE_LIFF_ID })
      .then(() => {
        if (liff.isLoggedIn()) liff.getProfile().then(setProfile);
      })
      .catch((err) => console.error(err));
  }, []);

  // バリデーションチェック
  const validateStep1 = () => {
    const newErrors: { [key: string]: string } = {};
    if (!data.gender) newErrors.gender = '性別を選択してください';
    if (!data.age) newErrors.age = '年代を選択してください';
    if (!data.pref) newErrors.pref = '居住地を選択してください';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep1 = () => {
    if (validateStep1()) setStep(2);
  };

  const handleNextStep2 = () => {
    if (!data.agreed) {
      setErrors({ agreed: '規約に同意してください' });
      return;
    }
    setStep(3);
  };

  const handleSubmit = async () => {
    try {
      await liff.sendMessages([{
        type: 'text',
        text: `【利用登録】\n性別: ${data.gender}\n年代: ${data.age}\n居住地: ${data.pref}`
      }]);
      liff.closeWindow();
    } catch (err) {
      alert("LINEアプリ内で送信してください。");
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen font-sans text-gray-800 pb-10 overflow-x-hidden">
      
      {/* 案内文エリア */}
      <div className="bg-white px-6 py-6 text-center border-b border-gray-100 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900 mb-2 tracking-tighter">利用登録・規約への同意</h1>
        <p className="text-[12px] leading-relaxed text-gray-500">
          阪神高速道路の走行実績に応じた限定クーポンをお届けするため、プロフィールの入力と利用規約への同意をお願いいたします。
        </p>
      </div>

      <main className="p-4 space-y-4 max-w-md mx-auto">
        
        {/* STEP 1: アンケート画面 */}
        {step === 1 && (
          <div className="animate-in fade-in duration-500 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
              <div className="flex items-center gap-2 text-hanshin-green font-bold text-lg">
                <span className="bg-hanshin-green text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
                アンケートにお答えください
              </div>

              {/* 性別 */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label className="font-bold text-sm">性別</label>
                  <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded">必須</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {['男性', '女性'].map(v => (
                    <button key={v} onClick={() => setData({...data, gender: v})} className={`py-3 border-2 rounded-xl font-bold transition-all ${data.gender === v ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>{v}</button>
                  ))}
                  <button onClick={() => setData({...data, gender: '回答しない'})} className={`col-span-2 py-3 border-2 rounded-xl font-bold transition-all ${data.gender === '回答しない' ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>回答しない</button>
                </div>
                {errors.gender && <p className="text-red-500 text-[10px] font-bold">！{errors.gender}</p>}
              </div>

              {/* 年代 */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label className="font-bold text-sm">年代</label>
                  <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded">必須</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {['10・20代', '30代', '40代', '50代'].map(v => (
                    <button key={v} onClick={() => setData({...data, age: v})} className={`py-3 border-2 rounded-xl font-bold transition-all ${data.age === v ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>{v}</button>
                  ))}
                  <button onClick={() => setData({...data, age: '60代以上'})} className={`col-span-2 py-3 border-2 rounded-xl font-bold transition-all ${data.age === '60代以上' ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>60代以上</button>
                </div>
                {errors.age && <p className="text-red-500 text-[10px] font-bold">！{errors.age}</p>}
              </div>

              {/* 居住地 */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label className="font-bold text-sm">居住地</label>
                  <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded">必須</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {['大阪府', '兵庫県', '京都府', '奈良県', '滋賀県', '和歌山県'].map(v => (
                    <button key={v} onClick={() => setData({...data, pref: v})} className={`py-3 border-2 rounded-xl font-bold transition-all ${data.pref === v ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>{v}</button>
                  ))}
                  <button onClick={() => setData({...data, pref: '関西以外'})} className={`col-span-2 py-3 border-2 rounded-xl font-bold transition-all ${data.pref === '関西以外' ? 'border-hanshin-green bg-green-50 text-hanshin-green shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>関西以外</button>
                </div>
                {errors.pref && <p className="text-red-500 text-[10px] font-bold">！{errors.pref}</p>}
              </div>
            </div>
            {/* 修正：ボタン視認性向上（白背景・緑枠・緑文字） */}
            <button onClick={handleNextStep1} className="w-full py-5 bg-white border-2 border-hanshin-green text-hanshin-green rounded-xl font-bold text-lg shadow-sm active:scale-95 transition-all">次へ進む</button>
          </div>
        )}

        {/* STEP 2: 規約同意画面 */}
        {step === 2 && (
          <div className="animate-in slide-in-from-right duration-300 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
              <div className="flex items-center gap-2 text-hanshin-green font-bold text-lg">
                <span className="bg-hanshin-green text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
                利用規約の確認
              </div>
              <div className="bg-blue-50 rounded-xl p-4 space-y-4">
                <p className="text-xs text-blue-800 leading-relaxed font-bold">規約を最後までスクロールして内容をご確認ください。</p>
                <div 
                  onScroll={(e) => {
                    const target = e.currentTarget;
                    if (target.scrollHeight - target.scrollTop <= target.clientHeight + 5) setHasScrolledTerms(true);
                  }}
                  className="h-48 bg-white border border-gray-200 rounded-lg p-3 text-[10px] overflow-y-scroll text-gray-500 leading-normal"
                >
                  【利用規約】<br />第1条（目的）... 本規約は、阪神高速道路株式会社が提供するサービス...<br />第2条... 取得したデータは厳重に管理し...<br />第3条... 取得したデータは厳重に管理し...<br />第4条... 取得したデータは厳重に管理し...<br />第5条... 取得したデータは厳重に管理し...<br />第6条... 取得したデータは厳重に管理し...<br /><br />
                  （スクロールして一番下まで到達すると同意チェックが有効になります。）<br /><br />
                  第10条（同意）... 内容を確認しました。
                </div>
                <label className={`flex items-center justify-center gap-3 py-2 transition-opacity ${!hasScrolledTerms ? 'opacity-30' : 'opacity-100 cursor-pointer'}`}>
                  <input type="checkbox" checked={data.agreed} disabled={!hasScrolledTerms} onChange={(e) => setData({...data, agreed: e.target.checked})} className="w-6 h-6 rounded accent-hanshin-green" />
                  <span className="font-bold text-gray-800">規約に同意する</span>
                </label>
              </div>
              {errors.agreed && <p className="text-red-500 text-xs text-center font-bold animate-pulse">！{errors.agreed}</p>}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="flex-1 py-4 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold active:scale-95 transition-all">戻る</button>
              {/* 修正：ボタン視認性向上 */}
              <button 
                onClick={handleNextStep2} 
                className={`flex-[2] py-4 rounded-xl font-bold text-lg shadow-sm active:scale-95 transition-all border-2 ${data.agreed ? 'bg-white border-hanshin-green text-hanshin-green' : 'bg-gray-100 border-gray-200 text-gray-300'}`}
              >
                内容の確認へ進む
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: 確認画面 */}
        {step === 3 && (
          <div className="animate-in slide-in-from-right duration-300 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-8">
              <h2 className="text-2xl font-bold text-center text-gray-900 tracking-tighter">登録内容の確認</h2>
              
              {/* 反映：最終画面にプロフィール表示 */}
              {profile && (
                <div className="flex flex-col items-center gap-3 pb-6 border-b border-gray-100">
                  <img src={profile.pictureUrl} className="w-20 h-20 rounded-full border-4 border-green-50 shadow-md" alt="profile icon" />
                  <p className="font-bold text-lg text-gray-800">{profile.displayName} 様</p>
                </div>
              )}

              <div className="space-y-5 text-sm">
                <div className="flex justify-between items-center"><span className="text-gray-400 font-bold">性別</span><span className="font-bold text-gray-800 bg-gray-50 px-3 py-1 rounded-lg">{data.gender}</span></div>
                <div className="flex justify-between items-center"><span className="text-gray-400 font-bold">年代</span><span className="font-bold text-gray-800 bg-gray-50 px-3 py-1 rounded-lg">{data.age}</span></div>
                <div className="flex justify-between items-center"><span className="text-gray-400 font-bold">居住地</span><span className="font-bold text-gray-800 bg-gray-50 px-3 py-1 rounded-lg">{data.pref}</span></div>
              </div>

              <div className="flex gap-3 pt-4">
                <button onClick={() => setStep(2)} className="flex-1 py-4 bg-white border-2 border-gray-100 text-gray-400 rounded-xl font-bold active:scale-95 transition-all">戻る</button>
                {/* 修正：ボタン視認性向上 */}
                <button onClick={handleSubmit} className="flex-[2] py-4 bg-white border-2 border-hanshin-green text-hanshin-green rounded-xl font-bold text-lg shadow-sm active:scale-95 transition-all hover:bg-green-50">この内容で登録する</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;