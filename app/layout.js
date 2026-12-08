import "./globals.css";

export const metadata = {
  title: "같이 일정",
  description: "링크 하나로 함께 쓰는 일정 공유 달력",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
