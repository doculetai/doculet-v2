
import React from 'react';

interface StatisticProps {
  value: string;
  label: string;
  change?: {
    value: string;
    direction: 'up' | 'down';
  };
}

const Statistic: React.FC<StatisticProps> = ({ value, label, change }) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <p className="text-fg-muted text-body-sm">{label}</p>
      <p className="text-fg text-heading-lg">{value}</p>
      {change && (
        <div className="flex items-center mt-2">
          <span className={`text-body-sm ${change.direction === 'up' ? 'text-success' : 'text-danger'}`}>
            {change.value}
          </span>
          <span className="text-fg-muted text-body-sm ml-1">vs last month</span>
        </div>
      )}
    </div>
  );
};

export default Statistic;
