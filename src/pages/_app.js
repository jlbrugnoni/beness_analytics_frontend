// import '@/styles/globals.css'

// export default function App({ Component, pageProps }) {



//   return <Component {...pageProps} />;
//   // return <Component {...pageProps} />
// }


import { StyledEngineProvider } from "@mui/material/styles";
import "@/styles/globals.css";

function MyApp({ Component, pageProps }) {
  return (
    <StyledEngineProvider injectFirst>
      <Component {...pageProps} />
      {process.env.NEXT_PUBLIC_LOCAL_ENVIRONMENT && <div role="status" style={{
        position: "fixed", bottom: 0, right: 0, zIndex: 2000, maxWidth: "100vw",
        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        padding: "2px 6px", borderRadius: 6, background: "#fff3cd", color: "#664d03",
        border: "1px solid #ffca2c", fontSize: 10, fontWeight: 700, pointerEvents: "none",
      }}>{process.env.NEXT_PUBLIC_LOCAL_ENVIRONMENT}</div>}
    </StyledEngineProvider>
  );
}

export default MyApp;