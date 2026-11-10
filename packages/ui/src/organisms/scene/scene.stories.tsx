/* eslint react/no-unknown-property: "off" */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Scene } from "./scene";

const tripoModel = new URL(
  "../assets/tripo_convert_d3b7f576-bdfa-4668-bffb-36ac1df2488d.glb",
  import.meta.url,
).href;

const meta = {
  title: "Organisms/Scene",
  component: Scene,
  parameters: { layout: "padded" },
  args: { height: 320 },
} satisfies Meta<typeof Scene>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--sp-4)" }}>
      {(
        [
          "default",
          "subtle",
          "muted",
          "primary",
          "success",
          "warning",
          "error",
          "info",
        ] as const
      ).map((variant) => (
        <Scene key={variant} {...args} height={120} variant={variant} />
      ))}
    </div>
  ),
};

export const WithMesh: Story = {
  render: (args) => (
    <Scene {...args} variant="primary">
      <mesh rotation={[0.4, 0.6, 0]}>
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial />
      </mesh>
    </Scene>
  ),
};

export const WithGlb: Story = {
  args: {
    src: tripoModel,
    height: 480,
    variant: "subtle",
    cameraPosition: [0, 0, 5],
    modelScale: 1,
  },
};
