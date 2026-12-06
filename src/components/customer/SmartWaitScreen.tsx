import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChefHat,
  Clock,
  Copy,
  Sparkles,
  UtensilsCrossed,
  Wifi,
  Award,
} from 'lucide-react';
import type { CafeSettings, Order } from '../../lib/types';

interface SmartWaitScreenProps {
  orders: Order[];
  settings: CafeSettings;
  onBackToMenu: () => void;
  onOpenBill: () => void;
}

const TRIVIA_QUESTIONS = [
  {
    q: 'Which Indian hill region is famous as the birthplace of Indian coffee?',
    options: ['Chikmagalur', 'Darjeeling', 'Munnar'],
    answer: 0,
    fact: 'Baba Budan planted 7 coffee beans in Chikmagalur in 1670!',
  },
  {
    q: 'What does tilting your NoWave table lamp do?',
    options: [
      'Dims the room lights',
      'Alerts your assigned waiter quietly',
      'Resets the Wi-Fi',
    ],
    answer: 1,
    fact: 'No waving across the room — just a gentle tilt signals your waiter!',
  },
  {
    q: 'What makes a traditional South Indian Filter Coffee frothy?',
    options: ['Steam wand', 'Pouring between dabarah & tumbler', 'Ice shaking'],
    answer: 1,
    fact: 'The dabarah-tumbler pour aerates the decoction & milk naturally.',
  },
];

const STEPS = [
  { key: 'pending', label: 'Order Sent', icon: Clock },
  { key: 'confirmed', label: 'Waiter Verified', icon: Check },
  { key: 'preparing', label: 'Cooking in Kitchen', icon: ChefHat },
  { key: 'served', label: 'Served', icon: UtensilsCrossed },
] as const;

function getStepIndex(status: Order['status']): number {
  switch (status) {
    case 'awaiting_otp':
      return 0;
    case 'otp_verified':
    case 'sent_to_kitchen':
      return 1;
    case 'preparing':
    case 'ready_to_serve':
      return 2;
    case 'served':
    case 'bill_requested':
    case 'bill_printed':
    case 'bill_presented':
    case 'paid':
      return 3;
    default:
      return 0;
  }
}

export const SmartWaitScreen: React.FC<SmartWaitScreenProps> = ({
  orders,
  settings,
  onBackToMenu,
  onOpenBill,
}) => {
  const [copiedWifi, setCopiedWifi] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [loyaltyPts, setLoyaltyPts] = useState(120);
  const [elapsedMins, setElapsedMins] = useState(0);

  const latestOrder = orders[0];
  const stepIdx = latestOrder ? getStepIndex(latestOrder.status) : 0;

  useEffect(() => {
    if (!latestOrder) return;
    const update = () => {
      const diff = Math.max(
        0,
        Math.floor((Date.now() - latestOrder.createdAt) / 60000)
      );
      setElapsedMins(diff);
    };
    update();
    const timer = window.setInterval(update, 15000);
    return () => window.clearInterval(timer);
  }, [latestOrder]);

  const handleCopyWifi = async () => {
    try {
      await navigator.clipboard.writeText(settings.wifiPassword);
      setCopiedWifi(true);
      window.setTimeout(() => setCopiedWifi(false), 2500);
    } catch {
      setCopiedWifi(true);
      window.setTimeout(() => setCopiedWifi(false), 2500);
    }
  };

  const currentTrivia = TRIVIA_QUESTIONS[quizIdx];

  const handleAnswer = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === currentTrivia.answer) {
      setLoyaltyPts((p) => p + 25);
    }
  };

  const nextTrivia = () => {
    setSelectedOption(null);
    setQuizIdx((i) => (i + 1) % TRIVIA_QUESTIONS.length);
  };

  if (!latestOrder) return null;

  const remainingMins = Math.max(2, latestOrder.estimatedPrepMins - elapsedMins);

  return (
    <div className="space-y-4">
      {/* Live Order Tracker */}
      <div className="rounded-3xl bg-white p-5 shadow-sm border border-stone-200/80">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
              Live Order Tracker • #{latestOrder.id}
            </span>
            <h3 className="text-lg font-bold text-stone-900 mt-0.5">
              {stepIdx === 3
                ? 'Enjoy your meal!'
                : `Estimated prep: ~${remainingMins} mins`}
            </h3>
          </div>
          {latestOrder.waiterName && latestOrder.status !== 'awaiting_otp' && (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              {latestOrder.tableName} is handled by {latestOrder.waiterName}
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const active = idx <= stepIdx;
            const current = idx === stepIdx;
            return (
              <div key={step.key} className="flex flex-col items-center text-center">
                <motion.div
                  animate={current ? { scale: [1, 1.08, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl border transition ${
                    active
                      ? 'border-stone-900 bg-stone-900 text-amber-300 shadow-sm'
                      : 'border-stone-200 bg-stone-50 text-stone-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </motion.div>
                <span
                  className={`mt-2 text-[11px] font-semibold leading-tight ${
                    active ? 'text-stone-900' : 'text-stone-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onBackToMenu}
            className="flex-1 rounded-2xl border border-stone-200 bg-stone-50 py-2.5 text-xs font-bold text-stone-800 hover:bg-stone-100"
          >
            + Add More Dishes
          </button>
          <button
            type="button"
            onClick={onOpenBill}
            className="flex-1 rounded-2xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            {orders.some((o) => o.status === 'bill_presented')
              ? 'Pay Bill Now'
              : 'View Bill Status'}
          </button>
        </div>

        {orders.some((o) => o.status === 'bill_printed') && (
          <p className="mt-2.5 text-center text-xs font-semibold text-sky-700">
            Your server is bringing your bill to the table...
          </p>
        )}
        {orders.some(
          (o) => o.status === 'served' || o.status === 'bill_requested'
        ) && (
          <p className="mt-2.5 text-center text-xs font-semibold text-amber-700">
            Your bill is being prepared by the counter...
          </p>
        )}
      </div>

      {/* 1-Tap Café Wi-Fi Card */}
      <div className="rounded-3xl bg-gradient-to-r from-sky-950 to-stone-900 p-4 text-white shadow-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-400/20 text-sky-300">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-sky-300">
                Free Café Wi-Fi
              </p>
              <p className="text-sm font-bold">{settings.wifiSsid}</p>
              <p className="text-xs text-stone-300 font-mono">
                Pass: {settings.wifiPassword}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyWifi}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-stone-900 shadow-xs transition hover:bg-sky-50"
          >
            {copiedWifi ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                1-Tap Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Table Trivia & Loyalty Points */}
      <div className="rounded-3xl bg-white p-5 shadow-sm border border-stone-200/80">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h4 className="text-sm font-bold text-stone-900">
              Table Trivia While You Wait
            </h4>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
            <Award className="w-3.5 h-3.5" />
            {loyaltyPts} pts
          </span>
        </div>

        <p className="mt-3 text-sm font-semibold text-stone-800">
          {currentTrivia.q}
        </p>

        <div className="mt-3 space-y-2">
          {currentTrivia.options.map((opt, idx) => {
            const isChosen = selectedOption === idx;
            const isCorrect = idx === currentTrivia.answer;
            let cls =
              'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100';
            if (selectedOption !== null) {
              if (isCorrect) {
                cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
              } else if (isChosen) {
                cls = 'border-rose-400 bg-rose-50 text-rose-900';
              }
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(idx)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {selectedOption !== null && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-amber-50/70 p-3 border border-amber-200/60">
            <p className="text-xs text-stone-700">{currentTrivia.fact}</p>
            <button
              type="button"
              onClick={nextTrivia}
              className="shrink-0 rounded-lg bg-stone-900 px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
