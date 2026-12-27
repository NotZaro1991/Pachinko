import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิดภายในแอปพลิเคชัน',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#07030e] p-6 text-zinc-100">
          <div className="w-full max-w-lg rounded-2xl border border-pink-500/35 bg-[#0f081c] p-6 shadow-2xl">
            <h1 className="font-display text-xl font-bold text-white">
              จำเป็นต้องรีเซ็ตหน้าจอตู้เกม
            </h1>
            <p className="mt-2 text-sm text-zinc-300">
              เกิดข้อผิดพลาดระหว่างการทำงานชั่วคราว คุณสามารถรีโหลดหน้าจอตู้เกมได้อย่างปลอดภัยโดยไม่สูญเสียความคืบหน้าบนคลาวด์
            </p>
            <div className="mt-4 max-h-28 overflow-auto rounded-lg border border-white/10 bg-black/50 p-3 font-mono text-xs text-pink-300">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-5 cursor-pointer rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
            >
              รีโหลดตู้เกม
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
