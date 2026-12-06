import { useState } from 'react'
import BusTab from './master/BusTab.jsx'
import PlottingTab from './master/PlottingTab.jsx'
import UserTab from './master/UserTab.jsx'

const TABS = [
  ['bus', 'Data Bus'],
  ['plotting', 'Plotting Sopir'],
  ['user', 'Manajemen Akun'],
]

export default function MasterData() {
  const [tab, setTab] = useState('bus')
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Master Data Armada & User</h1>
      <div className="flex gap-1 border-b border-slate-200">
        {TABS.map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === 'bus' && <BusTab />}
      {tab === 'plotting' && <PlottingTab />}
      {tab === 'user' && <UserTab />}
    </div>
  )
}
