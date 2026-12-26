import { Fragment } from "react";

/** An address as it is typed from the board. Where it does not fit into one line, it breaks before a slash. */
export const Address = ({ of }: { of: string }) => (
  <b>
    {of.split("/").map((part, i) => (
      <Fragment key={i}>
        {i > 0 && (
          <>
            <wbr />/
          </>
        )}
        {part}
      </Fragment>
    ))}
  </b>
);
