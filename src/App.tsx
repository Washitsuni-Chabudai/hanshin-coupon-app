import React, { useState, useEffect } from 'react';
import liff from '@line/liff';

// フォームデータの型定義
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
  const [data, setData] = useState<SurveyData>({
    gender: '',
    age: '',
    pref: '',
    agreed: false
  });
  const [isLiffInit, setIsLiffInit] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

useEffect(() => {
    const liffId = import.meta.env.VITE_LIFF_ID;
    liff.init({ liffId })
      .then(() => {
        setIsLiffInit(true);
        // ログイン済みならプロフィール取得
        if (liff.isLoggedIn()) {
          liff.getProfile().then(setProfile);
        } else {
          // 開発中のブラウザ確認用（LINE以外で開いた場合）
          liff.login(); 
        }
      })
      .catch((err: Error) => console.error("LIFF Init failed", err));
  }, []);

  const handleNext = () => {
    if (step === 1) {
      if (!data.gender) return alert("性別を選択してください");
      setStep(2); // 明示的に数値を指定することで型エラーを回避
    } else if (step === 2) {
      if (!data.age) return alert("年代を選択してください");
      setStep(3);
    }
  };

  const handleSubmit = async () => {
    if (!data.agreed) return alert("規約への同意が必要です");
    if (!isLiffInit) return alert("LIFFの初期化を待ってください");

    try {
      await liff.sendMessages([{
        type: 'text',
        text: `【登録】\n性別: ${data.gender}\n年代: ${data.age}\n居住地: ${data.pref}`
      }]);
      liff.closeWindow();
    } catch (error) {
      alert("送信に失敗しました。LINEアプリ内で実行してください。");
    }
  };

  return (
    <div className="app-container" style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
      <header style={{ marginBottom: '20px', textAlign: 'center' }}>
        <div style={{ fontSize: '12px', color: '#666' }}>STEP {step} / 3</div>
        <div style={{ height: '4px', background: '#eee', marginTop: '8px' }}>
          <div style={{ width: `${(step / 3) * 100}%`, height: '100%', background: '#06C755', transition: '0.3s' }} />
        </div>
      </header>

      {step === 1 && (
        <section>
          <h2>性別を教えてください</h2>
          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            {['男性', '女性', 'その他'].map(g => (
              <button 
                key={g}
                onClick={() => setData({ ...data, gender: g })}
                style={{ flex: 1, padding: '15px', border: data.gender === g ? '2px solid #06C755' : '1px solid #ccc' }}
              >
                {g}
              </button>
            ))}
          </div>
          <button onClick={handleNext} style={nextBtnStyle}>次へ</button>
        </section>
      )}

      {step === 2 && (
        <section>
          <h2>年代を選択してください</h2>
          <select 
            value={data.age} 
            onChange={(e) => setData({ ...data, age: e.target.value })}
            style={{ width: '100%', padding: '12px', marginTop: '20px', fontSize: '16px' }}
          >
            <option value="">選択してください</option>
            <option value="20代">20代</option>
            <option value="30代">30代</option>
            <option value="40代">40代</option>
          </select>
          <button onClick={handleNext} style={nextBtnStyle}>次へ</button>
        </section>
      )}

      {step === 3 && (
        <section className="animate-fade-in">
          <h2 className="text-xl font-bold border-l-4 border-hanshin-green pl-3 mb-6">最終確認</h2>
          
          {/* プロフィール表示カード */}
          {profile && (
            <div className="flex items-center space-x-4 bg-green-50 p-4 rounded-xl border border-green-100 mb-6">
              <img 
                src={profile.pictureUrl} 
                alt="Profile" 
                className="w-12 h-12 rounded-full border-2 border-white shadow-sm"
              />
              <div>
                <p className="text-xs text-hanshin-green font-bold">回答者</p>
                <p className="font-bold text-gray-800">{profile.displayName} 様</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3 shadow-inner">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">性別</span>
              <span className="font-bold">{data.gender}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">年代</span>
              <span className="font-bold">{data.age}</span>
            </div>
          </div>

          <label className="flex items-center space-x-3 mt-8 p-3 bg-gray-100 rounded-lg cursor-pointer">
            <input 
              type="checkbox" 
              className="w-5 h-5 accent-hanshin-green"
              checked={data.agreed} 
              onChange={(e) => setData({ ...data, agreed: e.target.checked })} 
            />
            <span className="text-sm font-medium text-gray-700">内容を確認しました</span>
          </label>

          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t shadow-lg md:relative md:bg-transparent md:border-none md:shadow-none md:p-0 mt-8">
            <button 
              onClick={handleSubmit} 
              disabled={!data.agreed}
              className={`w-full font-bold py-4 rounded-full shadow-md transition-all text-lg ${
                data.agreed ? 'bg-hanshin-green text-white active:scale-95' : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              この内容で送信する
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

const nextBtnStyle: React.CSSProperties = {
  width: '100%', padding: '15px', background: '#000', color: '#fff', 
  border: 'none', borderRadius: '8px', marginTop: '30px', fontWeight: 'bold'
};

export default App;