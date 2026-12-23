'use client';
import React, { type ReactNode } from 'react';

type DrawingBoundaryProps = {
  /** the message inside; a new one is drawn again after one that failed */
  message: unknown;
  fallback: ReactNode;
  children: ReactNode;
};

/** Keeps a message that cannot be drawn from taking the whole editor down, and what someone wrote with it. */
export class DrawingBoundary extends React.Component<DrawingBoundaryProps, { hasFailed: boolean }> {
  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override state = { hasFailed: false };

  override componentDidUpdate({ message }: DrawingBoundaryProps) {
    if (this.state.hasFailed && message !== this.props.message) this.setState({ hasFailed: false });
  }

  override render() {
    return this.state.hasFailed ? this.props.fallback : this.props.children;
  }
}
