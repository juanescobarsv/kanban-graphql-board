import { ApolloClient, InMemoryCache, ApolloLink, HttpLink, Observable } from "@apollo/client";
import { onError } from "@apollo/client/link/error";
import { createDemoApi } from "./demoApi";

interface ImportMetaEnv {
	readonly VITE_LIVE_API?: string;
	readonly VITE_GRAPHQL_API_URI?: string;
	readonly VITE_AUTH_TOKEN?: string;
}

const env = import.meta.env as ImportMetaEnv;

/**
 * The original API is gone, so the board runs on the in-browser demo API by default. Set
 * VITE_LIVE_API=true (and VITE_GRAPHQL_API_URI) to talk to a real GraphQL server instead.
 */
export const isDemoApi: boolean = env.VITE_LIVE_API !== "true";
const GRAPHQL_API_URI: string = env.VITE_GRAPHQL_API_URI ?? "http://localhost:4000/graphql";
const AUTH_TOKEN: string | undefined = env.VITE_AUTH_TOKEN;

const httpLink = new HttpLink({
	uri: GRAPHQL_API_URI,
	headers: {
		...(AUTH_TOKEN && { Authorization: `Bearer ${AUTH_TOKEN}` }),
	},
});

const errorLink = onError(({ graphQLErrors, networkError }) => {
	if (graphQLErrors) {
		graphQLErrors.forEach(({ message, locations, path }) => {
			const formattedLocations = locations ? JSON.stringify(locations) : "N/A";
			const formattedPath = path ? path.join(".") : "N/A";

			console.error(
				`[GraphQL error]: Message: ${message}, Location: ${formattedLocations}, Path: ${formattedPath}`,
			);
		});
	}

	if (networkError) {
		let errorMessage = networkError.message;

		// Check if networkError has a 'result' property (common for ServerParseError/ServerError)
		// Ensure 'result' is an object before stringifying it to prevent errors on non-object types
		if (
			"result" in networkError &&
			networkError.result &&
			typeof networkError.result === "object"
		) {
			errorMessage = JSON.stringify(networkError.result);
		}

		console.error(`[Network error]: ${errorMessage}`);
	}
});

const demoApi = createDemoApi();
const demoLink = new ApolloLink(
	(operation) =>
		new Observable((observer) => {
			const timer = setTimeout(() => {
				try {
					// As over HTTP: a Date arrives as an ISO string.
					const variables = JSON.parse(JSON.stringify(operation.variables)) as Record<
						string,
						unknown
					>;
					observer.next({ data: demoApi.resolve(operation.operationName, variables) });
					observer.complete();
				} catch (error) {
					observer.error(error);
				}
			}, 150);
			return () => clearTimeout(timer);
		}),
);

const link = ApolloLink.from([errorLink, isDemoApi ? demoLink : httpLink]);

const client = new ApolloClient({
	link: link,
	cache: new InMemoryCache({
		typePolicies: {
			// Every read returns the whole list, so a new list replaces the cached one.
			Query: { fields: { tasks: { merge: false } } },
		},
	}),
	devtools: { enabled: true },
});

export default client;
