
import React from 'react';
import { AgentStatus } from '../types';
import Loader from './Loader';

interface AgentStepProps {
  icon: React.ReactNode;
  title: string;
  status: AgentStatus;
  children: React.ReactNode;
}

const IdleIcon = () => (
    <div className="w-5 h-5 border-2 border-slate-500 rounded-full"></div>
);
const DoneIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);
const ErrorIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const StatusIndicator: React.FC<{ status: AgentStatus }> = ({ status }) => {
  switch (status) {
    case AgentStatus.WORKING:
      return <Loader className="w-6 h-6 text-indigo-400" />;
    case AgentStatus.DONE:
      return <DoneIcon />;
    case AgentStatus.ERROR:
        return <ErrorIcon />;
    case AgentStatus.IDLE:
    default:
      return <IdleIcon />;
  }
};

const getBorderColor = (status: AgentStatus) => {
    switch(status) {
        case AgentStatus.WORKING: return 'border-indigo-500';
        case AgentStatus.DONE: return 'border-green-500';
        case AgentStatus.ERROR: return 'border-red-500';
        default: return 'border-slate-700';
    }
}

const AgentStep: React.FC<AgentStepProps> = ({ icon, title, status, children }) => {
  return (
    <div className={`bg-slate-800/50 border ${getBorderColor(status)} rounded-xl shadow-lg transition-all duration-300`}>
      <div className="p-4 sm:p-6 border-b border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="text-slate-400">{icon}</div>
          <h3 className="text-lg font-semibold text-slate-200">{title}</h3>
        </div>
        <StatusIndicator status={status} />
      </div>
      <div className="p-4 sm:p-6">
        {children}
      </div>
    </div>
  );
};

export default AgentStep;
