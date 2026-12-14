export type SaveState = "idle" | "saving" | "saved";

export type AppHeaderProps = {
  title: string;
  saveState?: SaveState;
};
