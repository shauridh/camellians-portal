import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Cake, CalendarDays, ChevronRight, Newspaper, Vote } from "lucide-react";
import { usePortal } from "../app/portal";
import { Modal } from "./ui";
import { birthdaysToday, upcomingBirthdays } from "../domain/households";
import { isPollOpen, tallyPoll } from "../domain/polls";
import { formatDateShort, todayISO } from "../domain/format";

export function NotificationBell() {
  const { households, agenda, posts, polls } = usePortal();
  const [open, setOpen] = useState(false);
  const today = todayISO();

  const todaysBirthdays = birthdaysToday(households);
  const weekBirthdays = upcomingBirthdays(households, 7).filter(
    (moment) => moment.daysUntil > 0,
  );

  const upcoming = useMemo(
    () =>
      [...agenda]
        .filter((item) => item.date >= today)
        .sort((a, b) => (a.date < b.date ? -1 : 1))
        .slice(0, 2),
    [agenda, today],
  );

  const latestPosts = useMemo(
    () =>
      [...posts]
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return a.publishedAt < b.publishedAt ? 1 : -1;
        })
        .slice(0, 2),
    [posts],
  );

  const activePolls = useMemo(
    () => polls.filter((poll) => isPollOpen(poll)).slice(0, 2),
    [polls],
  );

  const hasUpdates =
    todaysBirthdays.length +
      weekBirthdays.length +
      upcoming.length +
      latestPosts.length +
      activePolls.length >
    0;

  function close() {
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="notif-bell"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={hasUpdates ? "Notifikasi warga, ada pembaruan" : "Notifikasi warga"}
        onClick={() => setOpen(true)}
      >
        <Bell size={18} />
        {hasUpdates ? <span className="notif-bell-dot" aria-hidden="true" /> : null}
      </button>

      <Modal
        open={open}
        onClose={close}
        title="Notifikasi warga"
        description="Kabar, agenda, poling, dan ulang tahun terbaru."
        sheet
      >
        {!hasUpdates ? (
          <p className="notif-empty">Belum ada notifikasi baru.</p>
        ) : (
          <div className="notif-sections">
            {todaysBirthdays.length > 0 || weekBirthdays.length > 0 ? (
              <section className="notif-section" aria-labelledby="notif-birthday">
                <p className="notif-section-title" id="notif-birthday">
                  <Cake size={14} /> Ulang tahun
                </p>
                <ul className="birthday-list">
                  {todaysBirthdays.map((entry) => (
                    <li key={entry.memberId}>
                      <span className="birthday-icon">
                        <Cake size={16} />
                      </span>
                      <span className="birthday-text">
                        <strong>{entry.name}</strong>
                        <small>
                          {entry.address} · genap {entry.age} tahun
                        </small>
                      </span>
                      <span className="birthday-when">
                        <strong>Hari ini</strong>
                      </span>
                    </li>
                  ))}
                  {weekBirthdays.map((moment) => (
                    <li key={moment.member.id}>
                      <span className="birthday-icon">
                        <Cake size={16} />
                      </span>
                      <span className="birthday-text">
                        <strong>{moment.member.name}</strong>
                        <small>{moment.household.address}</small>
                      </span>
                      <span className="birthday-when">
                        <strong>{moment.daysUntil} hari lagi</strong>
                        <small>genap {moment.age} th</small>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {latestPosts.length > 0 ? (
              <section className="notif-section" aria-labelledby="notif-news">
                <p className="notif-section-title" id="notif-news">
                  <Newspaper size={14} /> Kabar terbaru
                </p>
                <ul className="notif-list">
                  {latestPosts.map((post) => (
                    <li key={post.id}>
                      <Link
                        to="/kabar?tab=informasi"
                        className="notif-item"
                        onClick={close}
                      >
                        <span className="notif-item-copy">
                          <strong>{post.title}</strong>
                          <small>
                            {post.category} · {formatDateShort(post.publishedAt)}
                          </small>
                        </span>
                        <ChevronRight size={15} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {upcoming.length > 0 ? (
              <section className="notif-section" aria-labelledby="notif-agenda">
                <p className="notif-section-title" id="notif-agenda">
                  <CalendarDays size={14} /> Agenda terdekat
                </p>
                <ul className="notif-list">
                  {upcoming.map((item) => (
                    <li key={item.id}>
                      <Link to="/kabar?tab=agenda" className="notif-item" onClick={close}>
                        <span className="notif-item-copy">
                          <strong>{item.title}</strong>
                          <small>
                            {formatDateShort(item.date)} · {item.startTime}–{item.endTime} ·{" "}
                            {item.location}
                          </small>
                        </span>
                        <ChevronRight size={15} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {activePolls.length > 0 ? (
              <section className="notif-section" aria-labelledby="notif-polls">
                <p className="notif-section-title" id="notif-polls">
                  <Vote size={14} /> Poling aktif
                </p>
                <ul className="notif-list">
                  {activePolls.map((poll) => (
                    <li key={poll.id}>
                      <Link to="/kabar?tab=poling" className="notif-item" onClick={close}>
                        <span className="notif-item-copy">
                          <strong>{poll.question}</strong>
                          <small>{tallyPoll(poll).total} suara · masih terbuka</small>
                        </span>
                        <ChevronRight size={15} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </Modal>
    </>
  );
}
