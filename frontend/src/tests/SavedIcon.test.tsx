import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import SavedIcon from "../icons/SavedIcon";

describe("SavedIcon", () => {
  it("shows an outline with a star by default", () => {
    const { container } = render(<SavedIcon />);
    const paths = container.querySelectorAll("path");

    expect(paths.length).toBe(2);
    expect(paths[0].getAttribute("fill")).toBe("none");
  });

  it("fills the bookmark and hides the star when saved", () => {
    const { container } = render(<SavedIcon filled={true} />);
    const paths = container.querySelectorAll("path");

    expect(paths.length).toBe(1);
    expect(paths[0].getAttribute("fill")).toBe("currentColor");
  });
});
