export interface Line {
  text: string;
  // Higher wins when there is more to say than there is time.
  priority: number;
  // A newer line on the same topic makes an older one untrue.
  topic?: 'weather';
  // For a line that takes longer than most to read.
  seconds?: number;
}

const WAITING = 2;

// Shows one line at a time for long enough to read, dropping the least important when events
// arrive faster than that.
export class NarrationQueue {
  current: string | null = null;
  private waiting: Line[] = [];
  private remaining = 0;
  private topic: Line['topic'];

  constructor(private readonly seconds: number) {}

  push(line: Line): void {
    if (line.topic) {
      this.waiting = this.waiting.filter(({ topic }) => topic !== line.topic);
      if (this.remaining > 0 && this.topic === line.topic) {
        this.show(line);
        return;
      }
    }
    this.waiting.push(line);
    if (this.waiting.length > WAITING) {
      const least = Math.min(...this.waiting.map(({ priority }) => priority));
      // Of equally unimportant lines the oldest is the stalest.
      this.waiting.splice(
        this.waiting.findIndex(({ priority }) => priority === least),
        1,
      );
    }
    if (this.remaining <= 0) this.advance();
  }

  // Says this line now and forgets everything else.
  interrupt(line: Line): void {
    this.waiting = [];
    this.show(line);
  }

  update(elapsed: number): void {
    if (this.remaining <= 0) return;
    this.remaining -= elapsed;
    if (this.remaining <= 0) this.advance();
  }

  clear(): void {
    this.waiting = [];
    this.current = null;
    this.remaining = 0;
  }

  private advance(): void {
    const line = this.waiting.shift();
    if (line) {
      this.show(line);
    } else {
      this.clear();
    }
  }

  private show({ text, topic, seconds }: Line): void {
    this.current = text;
    this.topic = topic;
    this.remaining = seconds ?? this.seconds;
  }
}
