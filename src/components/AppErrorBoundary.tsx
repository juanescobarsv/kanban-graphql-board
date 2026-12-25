import React from "react";

interface ErrorBoundaryProps {
	children: React.ReactNode;
}

interface ErrorBoundaryState {
	hasError: boolean;
	error: Error | null;
}

export default class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
	constructor(props: ErrorBoundaryProps) {
		super(props);
		this.state = { hasError: false, error: null };
	}

	// This static method is called after an error has been thrown by a descendant component.
	static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return { hasError: true, error: error };
	}

	// This method is called after an error has been thrown.
	componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
		console.error("Uncaught error:", error, errorInfo);
	}

	render() {
		if (this.state.hasError) {
			return (
				<main className='status-page'>
					<h1 className='status-page__title'>Oops!</h1>
					<p className='status-page__text'>Something went wrong.</p>
					<p className='status-page__text'>
						{this.state.error?.message ?? "An unknown error occurred."}
					</p>
					<button
						onClick={() => this.setState({ hasError: false, error: null })}
						className='button'
					>
						Try again
					</button>
				</main>
			);
		}

		return this.props.children;
	}
}
