import React, { useEffect, useState } from 'react';
import { FloatButton } from 'antd';
import { MouseEvent } from 'react';
import { SchemaForUI } from '@pdfme/common';
import { FileSearchOutlined } from '@ant-design/icons';

const FindInput = (props: {
  schemasList: SchemaForUI[][];
  input: Record<string, any>;
  foundInput: (page: number, schemaId: string) => void;
}) => {
  const { schemasList, input, foundInput } = props;

  // Shows the total number of empty fields in the form on the button
  function calculateEmptyCount(): void {
    const emptyInputs = Object.keys(input).filter((i) => !input[i]);
    setBadgeCount({ count: emptyInputs.length });
  }
  const [badgeCount, setBadgeCount] = useState({ count: 0 });

  useEffect(() => {
    calculateEmptyCount();
  }, [JSON.stringify(props.input)]);

  let [lastFoundInput, setLastFoundInput] = useState({
    page: 0,
    index: 0,
    name: '',
  });
  const findInput = (e: MouseEvent, reset?: boolean): void => {
    // Find the first schema page with an empty input
    // Because it can continue from a non-required, we need to remove previous pages
    // const fromLastFound = schemasList.slice(lastFoundInput.page);

    const anyEmpty = Object.keys(input).filter((i) => !input[i]);

    // Only do any logic if there are empty inputs
    if (anyEmpty.length) {
      let pageWithEmpty = schemasList.findIndex((p) => p.find((s) => !input[s.name]));

      pageWithEmpty =
        pageWithEmpty > lastFoundInput.page || reset ? pageWithEmpty : lastFoundInput.page;

      if (pageWithEmpty > -1) {
        const emptySchemas = emptyInputsFromPage(pageWithEmpty);
        // Continue from page if its the same as before, or start from top of page if not
        const emptySchemaIndex = pageWithEmpty == lastFoundInput.page ? lastFoundInput.index : 0;

        const schema = emptySchemas[emptySchemaIndex];
        if (schema) {
          if (schema.required || lastFoundInput.name != emptySchemas[emptySchemaIndex].name) {
            // Required inputs should 'stick', first find of non-required inputs still jump
            setLastFoundInput({
              page: pageWithEmpty,
              index: emptySchemaIndex,
              name: schema.name,
            });
            foundInput(pageWithEmpty, schema.id);
          } else if (lastFoundInput.name == emptySchemas[emptySchemaIndex].name) {
            // Non required inputs should allow continuing if the button is clicked again
            if (emptySchemas[emptySchemaIndex + 1]) {
              // This page has another empty input

              setLastFoundInput({
                page: pageWithEmpty,
                index: emptySchemaIndex + 1,
                name: emptySchemas[emptySchemaIndex + 1].name,
              });
              foundInput(pageWithEmpty, emptySchemas[emptySchemaIndex + 1].id);
            } else {
              // Find the next page with empty schemas
              const startingPage = pageWithEmpty + 1;
              const remainingPages = schemasList.slice(startingPage);
              const nextPageWithEmpty =
                remainingPages.findIndex((p) => p.find((s) => !input[s.name])) + startingPage;
              // findIndex can be -1, causing nextPageWithEmpty to be less than startingPage
              // If its greater than startingPage, more empty inputs were found
              if (nextPageWithEmpty >= startingPage) {
                const emptySchemas = emptyInputsFromPage(nextPageWithEmpty);

                if (emptySchemas?.length) {
                  setLastFoundInput({
                    page: nextPageWithEmpty,
                    index: 0,
                    name: emptySchemas[0].name,
                  });
                  foundInput(nextPageWithEmpty, emptySchemas[0].id);
                }
              } else {
                // Loop back to first
                // Reset last found
                setLastFoundInput({
                  page: 0,
                  index: 0,
                  name: '',
                });
                // Redudantly call this function
                findInput(e, true);
              }
            }
          }
        }
      }
    }
  };

  const emptyInputsFromPage = (pageIndex: number) => {
    // Get all the schemas for that page
    const pageSchemas = schemasList[pageIndex];

    // Sort them by position - I believe by default they are ordered by added, then manually sortable?
    const sorted = pageSchemas.sort((a, b) => {
      return a.position.y - b.position.y || a.position.x - b.position.x;
    });

    // Find all empty inputs on the page
    const emptySchemas = sorted.filter((i) => !input[i.name]);
    return emptySchemas;
  };

  const buttonStyle = {
    top: `2vh`,
    right: `2vw`,
    width: `65px`,
    height: `65px`,
    fontSize: `40px`,
  };
  const iconStyle = {
    fontSize: '40px',
  };

  return (
    <FloatButton
      onClick={findInput}
      type="primary"
      icon={<FileSearchOutlined style={iconStyle} />}
      badge={badgeCount}
      tooltip="Jump to Empty Input"
      style={buttonStyle}
    />
  );
};

export default FindInput;
