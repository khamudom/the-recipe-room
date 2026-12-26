"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { useCookedRecipes } from "@/hooks/use-cooking-history";
import { useOrganizer } from "@/hooks/use-organizer";
import { useAuth } from "../../../lib/auth-context";
import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  Input,
  Textarea,
  Toast,
} from "@khamudom/lumen-ui-react";
import styles from "./profile.module.css";
import {
  ChefHat,
  Calendar,
  Heart,
  Layers,
  BookOpenText,
  Clock,
  Mail,
  PencilIcon,
  Shield,
  Trash2,
} from "lucide-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { useCookbookCount } from "@/hooks/use-recipes-query";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { supabase } from "../../../lib/supabase";

export default function ProfilePage() {
  const t = useTranslations("Profile");
  const locale = useLocale();
  const { user, loading } = useAuth();
  const { data: organizer } = useOrganizer();
  const { data: cooked } = useCookedRecipes();
  const { data: count } = useCookbookCount(user?.id);
  const metadata = user?.user_metadata;
  const name =
    typeof metadata?.full_name === "string" ? metadata.full_name.trim() : "";
  const bio = typeof metadata?.bio === "string" ? metadata.bio.trim() : "";
  const [isUpdateProfileOpen, setIsUpdateProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isUpdateEmailOpen, setIsUpdateEmailOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal-specific error states
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Form states
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    bio: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [emailForm, setEmailForm] = useState({
    newEmail: "",
    password: "",
  });

  const showSuccessMessage = (text: string) => {
    setSuccessMessage(text);
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  const clearModalErrors = () => {
    setProfileError(null);
    setPasswordError(null);
    setEmailError(null);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setProfileError(null);

    try {
      // Update user metadata
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: profileForm.fullName,
          bio: profileForm.bio,
        },
      });

      if (error) throw error;

      showSuccessMessage(t("profileUpdated"));
      setIsUpdateProfileOpen(false);
      setProfileForm({ fullName: "", bio: "" });
    } catch (error) {
      console.error("Error updating profile:", error);
      setProfileError(t("profileUpdateError"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError(t("passwordMismatch"));
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordError(t("passwordMinimum"));
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordForm.newPassword,
      });

      if (error) throw error;

      showSuccessMessage(t("passwordChanged"));
      setIsChangePasswordOpen(false);
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      console.error("Error changing password:", error);
      setPasswordError(t("passwordChangeError"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setEmailError(null);

    try {
      const { error } = await supabase.auth.updateUser({
        email: emailForm.newEmail,
      });

      if (error) throw error;

      showSuccessMessage(t("emailUpdateStarted"));
      setIsUpdateEmailOpen(false);
      setEmailForm({ newEmail: "", password: "" });
    } catch (error) {
      console.error("Error updating email:", error);
      setEmailError(t("emailUpdateError"));
    } finally {
      setIsLoading(false);
    }
  };

  function editProfile() {
    clearModalErrors();
    setProfileForm({ fullName: name, bio });
    setIsUpdateProfileOpen(true);
  }

  if (!user)
    return (
      <div className="book-page">
        <div className="book-width">
          <Chapter variant="profile" />
          <section className="book-sheet">
            <h1>{t("title")}</h1>
            {loading ? (
              <LoadingSpinner label={t("loading")} />
            ) : (
              <Link className="book-action" href="/auth/signin">
                {t("signInPrompt")}
              </Link>
            )}
          </section>
        </div>
      </div>
    );

  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="profile" />
        {successMessage && (
          <Toast
            variant="success"
            title={t("success")}
            description={successMessage}
            onClose={() => setSuccessMessage(null)}
          />
        )}

        <div className={styles.body}>
          <section className={styles.identity}>
            <div className={styles.monogram} aria-hidden="true">
              {(name || user.email || "R").charAt(0).toUpperCase()}
            </div>
            <div>
              <h1>{name || t("myProfile")}</h1>
              <p>{bio || user.email}</p>
            </div>
            <button onClick={editProfile}>
              <PencilIcon size={16} />
              {t("editProfile")}
            </button>
            <nav className={styles.stats} aria-label={t("statistics")}>
              {count != null && (
                <Link href="/my-recipes?visibility=mine">
                  <span>
                    <BookOpenText size={19} />
                    {count}
                  </span>
                  {t("ownRecipes", { count })}
                </Link>
              )}
              {organizer && (
                <>
                  <Link href="/collections">
                    <span>
                      <Layers size={19} />
                      {organizer.collections.length}
                    </span>
                    {t("collections", {
                      count: organizer.collections.length,
                    })}
                  </Link>
                  <Link href="/favorites">
                    <span>
                      <Heart size={19} />
                      {organizer.favorites.length}
                    </span>
                    {t("favorites", { count: organizer.favorites.length })}
                  </Link>
                </>
              )}
              {cooked && (
                <Link href="/history">
                  <span>
                    <ChefHat size={19} />
                    {cooked.ids.length}
                  </span>
                  {t("cooked")}
                </Link>
              )}
            </nav>
          </section>
          {/* Account Information & Actions - Two Columns */}
          <div className={styles.twoColumnSection}>
            {/* Account Information Card */}
            <Card className={styles.infoCard}>
              <CardHeader className={styles.cardHeader}>
                <Shield size={24} />
                <CardTitle>{t("accountInformation")}</CardTitle>
              </CardHeader>
              <CardDescription className={styles.cardSubtitle}>
                {t("accountInformationDescription")}
              </CardDescription>
              <CardContent className={styles.infoItems}>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>{t("emailAddress")}</span>
                  <span className={styles.infoValue}>{user.email}</span>
                </div>
                <div className={styles.infoItem}>
                  <Calendar size={20} />
                  <span className={styles.infoLabel}>{t("accountCreated")}</span>
                  <span className={styles.infoValue}>
                    {new Date(user.created_at).toLocaleDateString(locale)}
                  </span>
                </div>
                {user.last_sign_in_at && (
                  <div className={styles.infoItem}>
                    <Clock size={20} />
                    <span className={styles.infoLabel}>{t("lastSignIn")}</span>
                    <span className={styles.infoValue}>
                      {new Date(user.last_sign_in_at).toLocaleDateString(locale)}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Account Actions Card */}
            <Card className={styles.actionsCard}>
              <CardHeader className={styles.cardHeader}>
                <CardTitle>{t("accountActions")}</CardTitle>
              </CardHeader>
              <CardDescription className={styles.cardSubtitle}>
                {t("accountActionsDescription")}
              </CardDescription>
              <CardContent className={styles.actionButtons}>
                <Button
                  variant="outline"
                  icon={<PencilIcon size={20} />}
                  onClick={editProfile}
                >
                  {t("updateProfileInformation")}
                </Button>
                <Button
                  variant="outline"
                  icon={<Shield size={20} />}
                  onClick={() => {
                    clearModalErrors();
                    setIsChangePasswordOpen(true);
                  }}
                >
                  {t("changePassword")}
                </Button>
                <Button
                  variant="outline"
                  icon={<Mail size={20} />}
                  onClick={() => {
                    clearModalErrors();
                    setIsUpdateEmailOpen(true);
                  }}
                >
                  {t("updateEmailAddress")}
                </Button>
                <Link href="/data-deletion" className={styles.deletionLink}>
                  <Trash2 size={20} aria-hidden="true" />
                  {t("requestDeletion")}
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
        {/* Update Profile Dialog */}
        <Dialog
          open={isUpdateProfileOpen}
          onOpenChange={(open) => {
            setIsUpdateProfileOpen(open);
            if (!open) setProfileError(null);
          }}
          heading={t("updateProfileInformation")}
          className={styles.profileModal}
        >
          <form onSubmit={handleUpdateProfile} className={styles.form}>
            {profileError && (
              <Alert variant="destructive">
                <AlertDescription>{profileError}</AlertDescription>
              </Alert>
            )}
            <Input
              id="fullName"
              label={t("fullName")}
              type="text"
              value={profileForm.fullName}
              onChange={(e) =>
                setProfileForm({ ...profileForm, fullName: e.target.value })
              }
              placeholder={t("fullNamePlaceholder")}
              required
            />
            <Textarea
              id="bio"
              label={t("bio")}
              value={profileForm.bio}
              onChange={(e) =>
                setProfileForm({ ...profileForm, bio: e.target.value })
              }
              placeholder={t("bioPlaceholder")}
              rows={3}
            />
            <div className={styles.formActions}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUpdateProfileOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" loading={isLoading}>
                {isLoading ? t("updating") : t("updateProfile")}
              </Button>
            </div>
          </form>
        </Dialog>

        {/* Change Password Dialog */}
        <Dialog
          open={isChangePasswordOpen}
          onOpenChange={(open) => {
            setIsChangePasswordOpen(open);
            if (!open) setPasswordError(null);
          }}
          heading={t("changePassword")}
          className={styles.profileModal}
        >
          <form onSubmit={handleChangePassword} className={styles.form}>
            {passwordError && (
              <Alert variant="destructive">
                <AlertDescription>{passwordError}</AlertDescription>
              </Alert>
            )}
            <Input
              id="newPassword"
              label={t("newPassword")}
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  newPassword: e.target.value,
                })
              }
              placeholder={t("newPasswordPlaceholder")}
              required
            />
            <Input
              id="confirmPassword"
              label={t("confirmNewPassword")}
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  confirmPassword: e.target.value,
                })
              }
              placeholder={t("confirmNewPasswordPlaceholder")}
              required
            />
            <div className={styles.formActions}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsChangePasswordOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" loading={isLoading}>
                {isLoading ? t("changing") : t("changePassword")}
              </Button>
            </div>
          </form>
        </Dialog>

        {/* Update Email Dialog */}
        <Dialog
          open={isUpdateEmailOpen}
          onOpenChange={(open) => {
            setIsUpdateEmailOpen(open);
            if (!open) setEmailError(null);
          }}
          heading={t("updateEmailAddress")}
          className={styles.profileModal}
        >
          <form onSubmit={handleUpdateEmail} className={styles.form}>
            {emailError && (
              <Alert variant="destructive">
                <AlertDescription>{emailError}</AlertDescription>
              </Alert>
            )}
            <Input
              id="newEmail"
              label={t("newEmailAddress")}
              type="email"
              value={emailForm.newEmail}
              onChange={(e) =>
                setEmailForm({ ...emailForm, newEmail: e.target.value })
              }
              placeholder={t("newEmailPlaceholder")}
              required
            />
            <Input
              id="password"
              label={t("currentPassword")}
              type="password"
              value={emailForm.password}
              onChange={(e) =>
                setEmailForm({ ...emailForm, password: e.target.value })
              }
              placeholder={t("currentPasswordPlaceholder")}
              required
            />
            <div className={styles.formActions}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUpdateEmailOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" loading={isLoading}>
                {isLoading ? t("updating") : t("updateEmail")}
              </Button>
            </div>
          </form>
        </Dialog>

      </div>
    </div>
  );
}
