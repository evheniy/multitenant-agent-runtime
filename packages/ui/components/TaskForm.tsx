import { errorStyle, inputStyle, panel, primaryButton } from '../styles.js';
import { Spinner } from './Spinner.js';

export type TaskFormProps = {
  task: string;
  creating: boolean;
  createError: string | null;
  onTaskChange: (task: string) => void;
  onCreate: () => void;
};

export const TaskForm = ({ task, creating, createError, onTaskChange, onCreate }: TaskFormProps) => (
  <section style={panel}>
    <label htmlFor="task-input">
      <strong>Task</strong>
    </label>
    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
      <input id="task-input" value={task} onChange={(event) => onTaskChange(event.target.value)} style={inputStyle} />
      <button
        type="button"
        onClick={onCreate}
        disabled={creating || !task.trim()}
        style={{
          ...primaryButton,
          opacity: creating || !task.trim() ? 0.65 : 1,
        }}
      >
        {creating ? 'Starting…' : 'Start Agent Run'}
      </button>
    </div>
    {creating ? (
      <p>
        <Spinner label="Creating run" />
      </p>
    ) : null}
    {createError ? <p style={errorStyle}>{createError}</p> : null}
  </section>
);
