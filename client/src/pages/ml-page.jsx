import React, { useState } from 'react';
import { BrainCircuit, Landmark, Wallet, Clock, CheckCircle2, XCircle, AlertCircle, Loader2, Sparkles, User } from 'lucide-react';

export default function MLCreditPage() {
  const [customerId, setCustomerId] = useState('CUST001');
  const [amount, setAmount] = useState(10000);
  const [duration, setDuration] = useState(24);
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState(null);

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setPrediction(null);
    
    try {
      const response = await fetch('http://127.0.0.1:8041/api/ml/predict-loan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: customerId,
          amount: parseFloat(amount),
          duration: parseInt(duration)
        }),
      });
      
      const data = await response.json();
      setPrediction(data);
    } catch (error) {
      console.error('Prediction failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Hero Section */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <BrainCircuit className="text-emerald-400 h-8 w-8" />
          AI Credit Decision Engine
        </h1>
        <p className="text-slate-400">
          Advanced Machine Learning analysis for instant loan eligibility assessment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Input Form */}
        <div className="lg:col-span-5">
          <div className="amen-glass-pro p-8 space-y-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Sparkles size={40} className="text-emerald-400" />
            </div>
            
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Landmark size={20} className="text-emerald-400" />
              Loan Simulation
            </h2>

            <form onSubmit={handlePredict} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Customer ID</label>
                <input 
                  type="text" 
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500/50 transition-colors"
                  placeholder="e.g. CUST001"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Loan Amount (DT)</label>
                <div className="relative">
                  <Wallet className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input 
                    type="number" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-900/50 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:border-emerald-500/50 transition-colors"
                    placeholder="10000"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Duration (Months)</label>
                <div className="relative">
                  <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input 
                    type="number" 
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full bg-slate-900/50 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:border-emerald-500/50 transition-colors"
                    placeholder="24"
                    required
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-emerald-900/20 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><Loader2 className="animate-spin" size={20} /> Analyzing with AI...</>
                ) : (
                  <><BrainCircuit size={20} /> Run AI Prediction</>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Results Display */}
        <div className="lg:col-span-7">
          {!prediction && !loading && (
            <div className="h-full amen-glass-pro flex flex-col items-center justify-center p-12 text-center border-dashed">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
                <BrainCircuit size={40} className="text-slate-600" />
              </div>
              <h3 className="text-xl font-medium text-slate-300 mb-2">Ready for Analysis</h3>
              <p className="text-slate-500 max-w-sm">
                Enter customer and loan details on the left to start the AI-driven credit assessment.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-full amen-glass-pro flex flex-col items-center justify-center p-12 text-center">
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin"></div>
                <BrainCircuit className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-400 animate-pulse" size={32} />
              </div>
              <h3 className="text-xl font-medium text-white mt-8 mb-2">AI Reasoning in Progress</h3>
              <p className="text-slate-400">Consulting historical data and risk patterns...</p>
            </div>
          )}

          {prediction && (
            <div className="space-y-6">
              {/* Customer Header Info */}
              <div className="amen-glass-pro p-6 border-emerald-500/20 bg-emerald-500/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                      <User className="text-emerald-400" size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">{prediction.customer_name || 'Analyzed Customer'}</h3>
                      <p className="text-slate-400 text-sm flex items-center gap-2">
                        <span className="bg-white/5 px-2 py-0.5 rounded border border-white/10">{prediction.customer_id}</span>
                        • Income: {prediction.customer_income?.toLocaleString()} DT
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-xs font-bold uppercase tracking-tighter px-3 py-1 rounded-full border ${
                      prediction.customer_risk === 'High' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                      prediction.customer_risk === 'Medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 
                      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}>
                      {prediction.customer_risk} Risk Profile
                    </div>
                  </div>
                </div>
              </div>

              <div className={`h-full amen-glass-pro p-8 animate-in zoom-in duration-500 border-l-4 ${prediction.decision === 'Approved' ? 'border-l-emerald-500' : 'border-l-red-500'}`}>
              <div className="flex items-start justify-between mb-8">
                <div>
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-bold mb-4 ${
                    prediction.decision === 'Approved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {prediction.decision === 'Approved' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                    {prediction.decision}
                  </div>
                  <h3 className="text-3xl font-bold text-white">AI Credit Score: {prediction.confidence || 0}%</h3>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-500 uppercase tracking-widest font-bold">Risk Analysis</p>
                  <p className={`font-medium ${prediction.decision === 'Approved' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {prediction.decision === 'Approved' ? 'Safe to Proceed' : 'High Risk Level'}
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Reasoning & Analysis</h4>
                  <div className="grid gap-3">
                    {prediction.reasons && prediction.reasons.length > 0 ? (
                      prediction.reasons.map((reason, idx) => (
                        <div key={idx} className="flex items-center gap-3 bg-white/5 p-4 rounded-xl border border-white/5">
                          <div className={`w-2 h-2 rounded-full ${prediction.decision === 'Approved' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                          <p className="text-slate-200">{reason}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-500 italic">No specific reasons provided by the analysis engine.</p>
                    )}
                  </div>
                </div>

                <div className="bg-emerald-500/5 rounded-2xl p-6 border border-emerald-500/10">
                  <div className="flex gap-4">
                    <AlertCircle className="text-emerald-400 shrink-0" size={24} />
                    <div>
                      <h5 className="text-white font-semibold mb-1">Risk Summary</h5>
                      <p className="text-slate-400 text-sm leading-relaxed">
                        {prediction.risk_analysis || "No detailed risk summary available."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
