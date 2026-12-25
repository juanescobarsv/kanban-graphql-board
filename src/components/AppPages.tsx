import { Link } from "react-router-dom";
import AppLayout from "./AppLayout";

// BASIC RENDERS FOR THE APP
export const HomePage = () => (
	<div className='app-container'>
		<AppLayout />
	</div>
);

export const NotFoundPage = () => (
	<main className='status-page'>
		<h1 className='status-page__title'>404</h1>
		<p className='status-page__text'>Page Not Found</p>
		<Link to='/' className='button'>
			Go to Home
		</Link>
	</main>
);

export const ErrorPage = () => (
	<main className='status-page'>
		<h1 className='status-page__title'>Error!</h1>
		<p className='status-page__text'>Something went wrong.</p>
		<Link to='/' className='button'>
			Go to Home
		</Link>
	</main>
);
