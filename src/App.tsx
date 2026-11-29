import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { Suspense, lazy, useEffect, useLayoutEffect, useRef } from 'react';
import { applySeo } from '@/lib/seo';
import { AppShell } from '@/components/layout/AppShell';
import { VerifyEmailPage, UnverifiedBanner } from '@/pages/VerifyEmail';
import { useAuth } from '@/lib/auth';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Spinner } from '@/components/ui/primitives';

// 懒加载主要页面
const Home = lazy(() => import('@/pages/Home'));
const Explore = lazy(() => import('@/pages/Explore'));
const Notifications = lazy(() => import('@/pages/Notifications'));
const Bookmarks = lazy(() => import('@/pages/Bookmarks'));
const Profile = lazy(() => import('@/pages/Profile'));
const PostDetail = lazy(() => import('@/pages/PostDetail'));
const Compose = lazy(() => import('@/pages/Compose'));
const Login = lazy(() => import('@/pages/Login'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const OAuthCallback = lazy(() => import('@/pages/OAuthCallback'));
const Register = lazy(() => import('@/pages/Register'));
const Settings = lazy(() => import('@/pages/Settings'));
const Categories = lazy(() => import('@/pages/Categories'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const TermsPage = lazy(() => import('@/pages/Legal').then(m => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('@/pages/Legal').then(m => ({ default: m.PrivacyPage })));
const LicensePage = lazy(() => import('@/pages/Legal').then(m => ({ default: m.LicensePage })));

// 懒加载管理后台路由
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'));
const AdminOverview = lazy(() => import('@/pages/admin/AdminOverview'));
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers'));
const AdminPosts = lazy(() => import('@/pages/admin/AdminPosts'));
const AdminCategories = lazy(() => import('@/pages/admin/AdminCategories'));
const AdminReports = lazy(() => import('@/pages/admin/AdminReports'));
const AdminViews = lazy(() => import('@/pages/admin/AdminViews'));
const AdminNotify = lazy(() => import('@/pages/admin/AdminNotify'));
const AdminServices = lazy(() => import('@/pages/admin/AdminServices'));
const AdminSite = lazy(() => import('@/pages/admin/AdminSite'));
const AdminSso = lazy(() => import('@/pages/admin/AdminSso'));
const AdminModerators = lazy(() => import('@/pages/admin/AdminModerators'));
const AdminAdmins = lazy(() => import('@/pages/admin/AdminAdmins'));
const AdminAudit = lazy(() => import('@/pages/admin/AdminAudit'));
const AdminSeoPushes = lazy(() => import('@/pages/admin/AdminSeoPushes'));

/** 登录守卫 */
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, bootstrapping } = useAuth();
  const location = useLocation();
  if (bootstrapping) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

/** 路由级 SEO 兜底：每次导航更新 canonical/description（页面可随后用 applySeo 增强） */
function SeoBridge() {
  const location = useLocation();
  useEffect(() => {
    applySeo({ path: `${location.pathname}${location.search}` });
  }, [location.pathname, location.search]);
  return null;
}

/** 各路径的滚动位置记忆（返回 / 前进时恢复，其它导航回顶部） */
const scrollMemory = new Map<string, number>();

/** 页面切换动效：以路径为 key 重新挂载，让新页面播放轻微上浮淡入（anim-page） */
function PageTransition({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="anim-page">
      {children}
    </div>
  );
}

/** 滚动管理：前进/刷新进新页回顶部；浏览器返回/前进（POP）恢复该页上次位置 */
function ScrollManager() {
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const firstRender = useRef(true);
  const previousPath = useRef('');

  // 持续记录当前页滚动位置（离开前保留现场）
  useEffect(() => {
    const onScroll = () => scrollMemory.set(pathname, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  // 首次加载不干预（交给浏览器原生滚动恢复）；之后布局提交前恢复，避免闪跳
  // 管理后台内部切分区（/admin/*）保持当前滚动位置，不回顶
  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const prev = previousPath.current;
    previousPath.current = pathname;
    if (pathname.startsWith('/admin') && prev.startsWith('/admin')) return;
    const saved = navType === 'POP' ? scrollMemory.get(pathname) : undefined;
    window.scrollTo(0, saved ?? 0);
  }, [pathname, navType]);

  return null;
}

export default function App() {
  return (
    <AppShell>
      <UnverifiedBanner />
      <SeoBridge />
      <ScrollManager />
      <PageTransition>
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="flex justify-center py-20">
                <Spinner />
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
              <Route path="/bookmarks" element={<RequireAuth><Bookmarks /></RequireAuth>} />
              <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
              <Route path="/compose" element={<RequireAuth><Compose /></RequireAuth>} />
              <Route path="/post/:id" element={<PostDetail />} />
              <Route path="/u/:username" element={<Profile />} />
              <Route path="/login" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/auth/github/done" element={<OAuthCallback />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/license" element={<LicensePage />} />
              <Route path="/register" element={<Register />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="posts" element={<AdminPosts />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="reports" element={<AdminReports />} />
                <Route path="views" element={<AdminViews />} />
                <Route path="services" element={<AdminServices />} />
                <Route path="site" element={<AdminSite />} />
                <Route path="sso" element={<AdminSso />} />
                <Route path="notify" element={<AdminNotify />} />
                <Route path="moderators" element={<AdminModerators />} />
                <Route path="admins" element={<AdminAdmins />} />
                <Route path="audit" element={<AdminAudit />} />
                <Route path="seo-pushes" element={<AdminSeoPushes />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </PageTransition>
    </AppShell>
  );
}
