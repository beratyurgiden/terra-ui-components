import '../file-upload.js'
import { expect, fixture, html, oneEvent } from '@open-wc/testing'
import type TerraFileUpload from '../file-upload.component.js'

function makeFile(name = 'granule.txt'): File {
    return new File(['data'], name, { type: 'text/plain' })
}

function getDropzone(el: TerraFileUpload): HTMLElement {
    return el.shadowRoot!.querySelector<HTMLElement>('[part="dropzone"]')!
}

// Dispatches a real, cancelable drag event so tests can check `defaultPrevented`.
// If `dragover` or `drop` is not canceled, the browser opens the file instead.
function dispatchDrag(
    target: HTMLElement,
    type: 'dragover' | 'dragleave' | 'drop',
    files: File[] = []
): DragEvent {
    const dataTransfer = new DataTransfer()
    files.forEach(file => dataTransfer.items.add(file))
    const event = new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        dataTransfer,
    })
    target.dispatchEvent(event)
    return event
}

function getFileNames(el: TerraFileUpload): string[] {
    return el.getFiles().map(file => file.name)
}

describe('<terra-file-upload>', () => {
    it('should render an empty dropzone by default', async () => {
        const el = await fixture<TerraFileUpload>(
            html`<terra-file-upload></terra-file-upload>`
        )

        expect(getDropzone(el)).to.exist
        expect(el.getFiles()).to.deep.equal([])
    })

    describe('drag and drop', () => {
        it('should add a dropped file and emit terra-change', async () => {
            const el = await fixture<TerraFileUpload>(
                html`<terra-file-upload></terra-file-upload>`
            )
            const change = oneEvent(el, 'terra-change')

            const drop = dispatchDrag(getDropzone(el), 'drop', [makeFile()])
            await change

            expect(drop.defaultPrevented).to.be.true
            expect(getFileNames(el)).to.deep.equal(['granule.txt'])
        })

        it('should highlight the dropzone only while a file is dragged over it', async () => {
            const el = await fixture<TerraFileUpload>(
                html`<terra-file-upload></terra-file-upload>`
            )
            const dropzone = getDropzone(el)

            dispatchDrag(dropzone, 'dragover')
            await el.updateComplete
            expect(dropzone).to.have.class('file-upload__dropzone--dragging')

            dispatchDrag(dropzone, 'dragleave')
            await el.updateComplete
            expect(dropzone).to.not.have.class('file-upload__dropzone--dragging')
        })

        it('should ignore dropped files when disabled', async () => {
            const el = await fixture<TerraFileUpload>(
                html`<terra-file-upload disabled></terra-file-upload>`
            )

            dispatchDrag(getDropzone(el), 'drop', [makeFile()])

            expect(el.getFiles()).to.deep.equal([])
        })

        it('should accept a dropped file after clearFiles()', async () => {
            const el = await fixture<TerraFileUpload>(
                html`<terra-file-upload></terra-file-upload>`
            )
            dispatchDrag(getDropzone(el), 'drop', [makeFile('first.txt')])
            await el.updateComplete
            el.clearFiles()
            await el.updateComplete

            const dragover = dispatchDrag(getDropzone(el), 'dragover')
            const drop = dispatchDrag(getDropzone(el), 'drop', [
                makeFile('second.txt'),
            ])

            expect(dragover.defaultPrevented).to.be.true
            expect(drop.defaultPrevented).to.be.true
            expect(getFileNames(el)).to.deep.equal(['second.txt'])
        })

        it('should accept a dropped file after being moved in the DOM', async () => {
            const container = await fixture<HTMLElement>(
                html`<div>
                    <terra-file-upload></terra-file-upload>
                    <section></section>
                </div>`
            )
            const el = container.querySelector<TerraFileUpload>('terra-file-upload')!
            container.querySelector('section')!.append(el)
            await el.updateComplete

            dispatchDrag(getDropzone(el), 'drop', [makeFile()])

            expect(getFileNames(el)).to.deep.equal(['granule.txt'])
        })
    })
})
