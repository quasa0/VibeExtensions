// The icon at the start of a work-log row, as in T3 Code: the tool's own line icon when it came
// back clean, a spinner while it runs, a clock while a wait is still waiting, an alert on failure.
// The state is read from the wrapper's `.dot.<state>` class; this only picks the drawing.
import type { ToolDotState } from '@/lib/transcript';
import {
  AlertIcon,
  CameraIcon,
  ClockIcon,
  FlaskIcon,
  ListIcon,
  NetworkIcon,
  PackageIcon,
  PageIcon,
  PaletteIcon,
  SearchIcon,
  SparklesIcon,
  SpinnerIcon,
  TerminalIcon,
  WrenchIcon,
} from './icons';

const BY_TOOL: Record<string, () => React.JSX.Element> = {
  get_page: PageIcon,
  find_elements: SearchIcon,
  get_styles: PaletteIcon,
  list_network_requests: NetworkIcon,
  get_network_response: NetworkIcon,
  run_script: TerminalIcon,
  test_mod: FlaskIcon,
  wait_for: ClockIcon,
  screenshot: CameraIcon,
  open_mod: PackageIcon,
  propose_mod: SparklesIcon,
};

export function ToolGlyph({ name, state }: { name?: string; state: ToolDotState | 'steps' }) {
  if (state === 'running') return <SpinnerIcon />;
  if (state === 'error') return <AlertIcon />;
  if (state === 'waiting') return <ClockIcon />;
  if (state === 'steps') return <ListIcon />;
  const Glyph = (name && BY_TOOL[name]) || WrenchIcon;
  return <Glyph />;
}
