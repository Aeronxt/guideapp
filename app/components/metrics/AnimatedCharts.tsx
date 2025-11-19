'use client'

import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

interface AnimatedLineChartProps {
  data: { date: string; value: number }[];
  title?: string;
  color?: string;
  height?: number;
}

export const AnimatedLineChart: React.FC<AnimatedLineChartProps> = ({
  data,
  title,
  color = '#3B82F6',
  height = 300
}) => {
  const [animatedData, setAnimatedData] = useState<typeof data>([]);

  useEffect(() => {
    // Animate data points appearing one by one
    let currentIndex = 0;
    const interval = setInterval(() => {
      if (currentIndex < data.length) {
        setAnimatedData(prev => [...prev, data[currentIndex]]);
        currentIndex++;
      } else {
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [data]);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={animatedData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12, fill: '#6B7280' }}
            stroke="#9CA3AF"
          />
          <YAxis 
            tick={{ fontSize: 12, fill: '#6B7280' }}
            stroke="#9CA3AF"
          />
          <Tooltip 
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke={color}
            strokeWidth={3}
            dot={{ fill: color, r: 4 }}
            activeDot={{ r: 6 }}
            animationDuration={500}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

interface AnimatedAreaChartProps {
  data: { date: string; value: number }[];
  title?: string;
  color?: string;
  height?: number;
}

export const AnimatedAreaChart: React.FC<AnimatedAreaChartProps> = ({
  data,
  title,
  color = '#3B82F6',
  height = 300
}) => {
  const [animatedData, setAnimatedData] = useState<typeof data>([]);

  useEffect(() => {
    let currentIndex = 0;
    const interval = setInterval(() => {
      if (currentIndex < data.length) {
        setAnimatedData(prev => [...prev, data[currentIndex]]);
        currentIndex++;
      } else {
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [data]);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={animatedData}>
          <defs>
            <linearGradient id={`colorGradient-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12, fill: '#6B7280' }}
            stroke="#9CA3AF"
          />
          <YAxis 
            tick={{ fontSize: 12, fill: '#6B7280' }}
            stroke="#9CA3AF"
          />
          <Tooltip 
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke={color}
            strokeWidth={2}
            fill={`url(#colorGradient-${color})`}
            animationDuration={500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

interface AnimatedBarChartProps {
  data: { name: string; value: number }[];
  title?: string;
  color?: string;
  height?: number;
  horizontal?: boolean;
}

export const AnimatedBarChart: React.FC<AnimatedBarChartProps> = ({
  data,
  title,
  color = '#3B82F6',
  height = 300,
  horizontal = false
}) => {
  const [animatedData, setAnimatedData] = useState<typeof data>([]);

  useEffect(() => {
    let currentIndex = 0;
    const interval = setInterval(() => {
      if (currentIndex < data.length) {
        setAnimatedData(prev => [...prev, data[currentIndex]]);
        currentIndex++;
      } else {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [data]);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={animatedData} layout={horizontal ? 'vertical' : 'horizontal'}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          {horizontal ? (
            <>
              <XAxis type="number" tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
            </>
          ) : (
            <>
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
            </>
          )}
          <Tooltip 
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Bar 
            dataKey="value" 
            fill={color}
            radius={[8, 8, 0, 0]}
            animationDuration={500}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

interface AnimatedStackedBarChartProps {
  data: { name: string; new: number; churned: number }[];
  title?: string;
  height?: number;
}

export const AnimatedStackedBarChart: React.FC<AnimatedStackedBarChartProps> = ({
  data,
  title,
  height = 300
}) => {
  const [animatedData, setAnimatedData] = useState<typeof data>([]);

  useEffect(() => {
    let currentIndex = 0;
    const interval = setInterval(() => {
      if (currentIndex < data.length) {
        setAnimatedData(prev => [...prev, data[currentIndex]]);
        currentIndex++;
      } else {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [data]);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={animatedData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
          <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
          <Tooltip 
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Legend />
          <Bar dataKey="new" stackId="a" fill="#10B981" radius={[0, 0, 0, 0]} animationDuration={500} />
          <Bar dataKey="churned" stackId="a" fill="#EF4444" radius={[8, 8, 0, 0]} animationDuration={500} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

interface AnimatedPieChartProps {
  data: { name: string; value: number }[];
  title?: string;
  height?: number;
}

export const AnimatedPieChart: React.FC<AnimatedPieChartProps> = ({
  data,
  title,
  height = 300
}) => {
  const [animationComplete, setAnimationComplete] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimationComplete(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
            animationDuration={1000}
            animationBegin={0}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

interface WaterfallChartProps {
  data: { name: string; value: number; type: 'positive' | 'negative' | 'total' }[];
  height?: number;
}

export const WaterfallChart: React.FC<WaterfallChartProps> = ({
  data,
  height = 300
}) => {
  const [animatedData, setAnimatedData] = useState<typeof data>([]);

  useEffect(() => {
    let currentIndex = 0;
    const interval = setInterval(() => {
      if (currentIndex < data.length) {
        setAnimatedData(prev => [...prev, data[currentIndex]]);
        currentIndex++;
      } else {
        clearInterval(interval);
      }
    }, 150);

    return () => clearInterval(interval);
  }, [data]);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={animatedData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
          <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} stroke="#9CA3AF" />
          <Tooltip 
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Bar 
            dataKey="value" 
            fill="#3B82F6"
            radius={[8, 8, 0, 0]}
            animationDuration={500}
          >
            {animatedData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={
                  entry.type === 'positive' ? '#10B981' : 
                  entry.type === 'negative' ? '#EF4444' : 
                  '#3B82F6'
                } 
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

