import Icon from './Icon.jsx';
import { CourseCard } from './Home.jsx';

export default function Courses({ courses, settings, onOpenCourse }) {
  return (
    <>
      <div className="page-title">
        <h2>Darsliklar</h2>
        <p className="muted small">Testdan {settings.passPercent}% va undan yuqori olsangiz, keyingi mavzu ochiladi</p>
      </div>
      {courses.map((c) => (
        <CourseCard key={c.id} c={c} large onClick={() => onOpenCourse(c.id)} />
      ))}
      {!courses.length && (
        <div className="empty-state">
          <Icon name="book" size={36} />
          <p>Hozircha darsliklar yo'q</p>
        </div>
      )}
    </>
  );
}
