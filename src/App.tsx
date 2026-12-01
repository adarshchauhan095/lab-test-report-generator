import { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AuthProvider } from '@/context/AuthContext';
import { MainLayout } from '@/layouts/MainLayout';

const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const ExplorePage = lazy(() =>
  import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage }))
);
const TemplateDetailsPage = lazy(() =>
  import('@/pages/TemplateDetailsPage').then((m) => ({ default: m.TemplateDetailsPage }))
);
const PricingPage = lazy(() =>
  import('@/pages/PublicInfoPages').then((m) => ({ default: m.PricingPage }))
);
const HowItWorksPage = lazy(() =>
  import('@/pages/PublicInfoPages').then((m) => ({ default: m.HowItWorksPage }))
);
const AboutUsPage = lazy(() =>
  import('@/pages/PublicInfoPages').then((m) => ({ default: m.AboutUsPage }))
);
const ContactUsPage = lazy(() =>
  import('@/pages/PublicInfoPages').then((m) => ({ default: m.ContactUsPage }))
);
const FaqPage = lazy(() => import('@/pages/PublicInfoPages').then((m) => ({ default: m.FaqPage })));
const PolicyPage = lazy(() =>
  import('@/pages/PublicInfoPages').then((m) => ({ default: m.PolicyPage }))
);

const LoginPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const SignUpPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.SignUpPage })));
const ForgotPasswordPage = lazy(() =>
  import('@/pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const VerifyEmailPage = lazy(() =>
  import('@/pages/AuthPages').then((m) => ({ default: m.VerifyEmailPage }))
);
const AccountManagementPage = lazy(() =>
  import('@/pages/AuthPages').then((m) => ({ default: m.AccountManagementPage }))
);

const MyInvitationsPage = lazy(() =>
  import('@/pages/DashboardPages').then((m) => ({ default: m.MyInvitationsPage }))
);
const PaymentHistoryPage = lazy(() =>
  import('@/pages/DashboardPages').then((m) => ({ default: m.PaymentHistoryPage }))
);
const DeleteAccountPage = lazy(() =>
  import('@/pages/DashboardPages').then((m) => ({ default: m.DeleteAccountPage }))
);

const InvitationEditorPage = lazy(() =>
  import('@/features/editor/InvitationEditorPage').then((m) => ({
    default: m.InvitationEditorPage,
  }))
);
const PublicInvitationPage = lazy(() =>
  import('@/pages/PublicInvitationPage').then((m) => ({ default: m.PublicInvitationPage }))
);
const ExpiredInvitationPage = lazy(() =>
  import('@/pages/PublicInvitationPage').then((m) => ({ default: m.ExpiredInvitationPage }))
);

const AdminLoginPage = lazy(() =>
  import('@/pages/AdminPages').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/AdminPages').then((m) => ({ default: m.AdminDashboardPage }))
);

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center text-sm text-stone-500">
      Loading InviteStudio...
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <HashRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Standalone Guest Experience Routes */}
              <Route path="/i/:slug" element={<PublicInvitationPage />} />
              <Route path="/expired" element={<ExpiredInvitationPage />} />

              {/* Platform Layout Routes */}
              <Route
                path="*"
                element={
                  <MainLayout>
                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/explore" element={<ExplorePage />} />
                        <Route
                          path="/weddings"
                          element={
                            <ExplorePage
                              lockedOccasion="weddings"
                              pageTitle="Wedding Invitations"
                              pageSubtitle="Hindu, Sikh, Muslim, Christian, Jain, Buddhist, Interfaith, Destination & Multi-Function Suites."
                            />
                          }
                        />
                        <Route
                          path="/birthdays"
                          element={
                            <ExplorePage
                              lockedOccasion="birthdays"
                              pageTitle="Birthday Invitations"
                              pageSubtitle="First birthdays, themed kids parties, milestone celebrations, and surprise gatherings."
                            />
                          }
                        />
                        <Route
                          path="/anniversaries"
                          element={
                            <ExplorePage
                              lockedOccasion="anniversaries"
                              pageTitle="Anniversary Invitations"
                              pageSubtitle="Silver Jubilees, Golden Jubilees, and cherished relationship milestones."
                            />
                          }
                        />
                        <Route
                          path="/occasions"
                          element={
                            <ExplorePage
                              lockedOccasion="other"
                              pageTitle="Other Special Occasions"
                              pageSubtitle="Housewarming, Grah Pravesh, Baby Showers, Graduations, Corporate Events & Festivals."
                            />
                          }
                        />
                        <Route path="/occasions/:categorySlug" element={<ExplorePage />} />
                        <Route path="/templates/:templateId" element={<TemplateDetailsPage />} />
                        <Route path="/pricing" element={<PricingPage />} />
                        <Route path="/how-it-works" element={<HowItWorksPage />} />
                        <Route path="/about" element={<AboutUsPage />} />
                        <Route path="/contact" element={<ContactUsPage />} />
                        <Route path="/faq" element={<FaqPage />} />

                        <Route
                          path="/privacy-policy"
                          element={
                            <PolicyPage
                              title="Privacy Policy"
                              sections={[
                                { heading: 'Minimal Data Collection', body: 'We collect only the account details and event fields you explicitly provide to generate your invitation.' },
                                { heading: 'Temporary Photo Retention', body: 'Uploaded photos are compressed, stripped of EXIF GPS coordinates, and purged automatically after your event expires.' },
                              ]}
                            />
                          }
                        />
                        <Route
                          path="/terms"
                          element={
                            <PolicyPage
                              title="Terms & Conditions"
                              sections={[
                                { heading: 'Acceptable Use', body: 'Users must only upload lawful photography they own or are permitted to share.' },
                                { heading: 'Template Entitlements', body: 'Free templates may be published without charge; premium templates unlock upon verified checkout.' },
                              ]}
                            />
                          }
                        />
                        <Route
                          path="/refund-policy"
                          element={
                            <PolicyPage
                              title="Refund Policy"
                              sections={[
                                { heading: 'Duplicate & Failed Charges', body: 'Any duplicate or failed payment capture is refunded to the original payment method within 5-7 business days via Razorpay reconciliation.' },
                              ]}
                            />
                          }
                        />
                        <Route
                          path="/data-deletion"
                          element={
                            <PolicyPage
                              title="Data & Photo Deletion Policy"
                              sections={[
                                { heading: 'Automated Expiry Cleanup', body: 'After the configured retention window past your final scheduled ceremony, all uploaded originals, resized WebP files, thumbnails, and public endpoints are deleted permanently.' },
                                { heading: 'Immediate Self-Service Deletion', body: 'Deleting an invitation or closing your account triggers immediate cascade deletion of all associated photo assets.' },
                              ]}
                            />
                          }
                        />

                        {/* Auth Routes */}
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/signup" element={<SignUpPage />} />
                        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                        <Route path="/verify-email" element={<VerifyEmailPage />} />
                        <Route path="/account" element={<AccountManagementPage />} />

                        {/* Customer Dashboard & Editor */}
                        <Route path="/dashboard" element={<MyInvitationsPage />} />
                        <Route path="/dashboard/payments" element={<PaymentHistoryPage />} />
                        <Route path="/dashboard/settings" element={<AccountManagementPage />} />
                        <Route path="/dashboard/delete-account" element={<DeleteAccountPage />} />
                        <Route path="/create" element={<InvitationEditorPage />} />
                        <Route path="/editor/:id" element={<InvitationEditorPage />} />

                        {/* Admin Console */}
                        <Route path="/admin/login" element={<AdminLoginPage />} />
                        <Route path="/admin" element={<AdminDashboardPage />} />

                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </Suspense>
                  </MainLayout>
                }
              />
            </Routes>
          </Suspense>
        </HashRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
