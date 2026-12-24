import { useState } from 'react'
import { usePlant, useResource, fieldValues } from '../api'
import { Heading, Field, Table, Loading, Editor } from '../components/UI'

export default function Plants() {
  const { can, run } = usePlant()
  const query = useResource('plants')
  const [edit, setEdit] = useState(null)
  const writable = can()
  function controls(path, row) {
    return (
      <div className="row">
        <button onClick={() => setEdit({ path, row })}>Edit</button>
        <button className="danger" onClick={() => setEdit({ path, row, remove: true })}>
          Delete
        </button>
      </div>
    )
  }
  function submit(e) {
    const { path, row, parent, remove } = edit
    if (remove) return run(path + '/' + row.id, 'DELETE')
    const values = fieldValues(e)
    if (parent) values.plantId = parent
    return row ? run(path + '/' + row.id, 'PATCH', values) : run(path, 'POST', values)
  }
  if (!query.data) return <Loading query={query} />
  const subject = edit?.path === 'areas' ? 'area' : 'plant'
  return (
    <>
      <Heading
        title="Plants and areas"
        subtitle="The process diagram follows the original water plant. All areas are available in the registers."
      >
        {writable && (
          <button className="primary" onClick={() => setEdit({ path: 'plants' })}>
            Add plant
          </button>
        )}
      </Heading>
      {query.data.data.map((plant) => (
        <section key={plant.id} className="panel">
          <div className="row spread">
            <div>
              <h2>{plant.name}</h2>
              <p>{plant.description}</p>
            </div>
            {writable && (
              <div className="row">
                <button onClick={() => setEdit({ path: 'areas', parent: plant.id })}>Add area</button>
                {controls('plants', plant)}
              </div>
            )}
          </div>
          <Table
            headers={['Area', 'Description', 'Equipment', 'Instruments', 'Controllers', 'Actions']}
            rows={plant.areas}
            render={(a) => [
              a.name,
              a.description,
              a._count.equipment,
              a._count.instruments,
              a._count.controllers,
              writable ? controls('areas', a) : null,
            ]}
          />
        </section>
      ))}
      {edit && (
        <Editor
          title={(edit.remove ? 'Delete ' : edit.row ? 'Edit ' : 'Add ') + subject}
          close={() => setEdit(null)}
          submit={submit}
          action={edit.remove ? 'Confirm deletion' : 'Save changes'}
        >
          {edit.remove ? (
            <p>
              Remove {edit.row.name}? Only empty records can be removed. Unused controllers in a deleted
              area will be removed too.
            </p>
          ) : (
            <>
              <Field label="Name" name="name" required maxLength={100} defaultValue={edit.row?.name} />
              <Field
                label="Description"
                name="description"
                maxLength={500}
                defaultValue={edit.row?.description}
              />
              {edit.parent && <p>A virtual controller is created with this area.</p>}
            </>
          )}
        </Editor>
      )}
    </>
  )
}
