// Python in a separate thread: the page can kill it if a loop never ends.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";
const RUNNER = `
import contextlib, io, traceback
def run_exercise(src, check):
    buf, ns = io.StringIO(), {"__name__": "__main__"}
    err, msg = "", ""
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        try:
            exec(compile(src, "your_code.py", "exec"), ns)
        except SyntaxError:
            err = "".join(traceback.format_exc(limit=0))
        except BaseException as e:
            tb = e.__traceback__.tb_next
            err = "".join(traceback.format_exception(type(e), e, tb))
    out = buf.getvalue()
    if err:
        return [out, err, False, ""]
    if not check:
        return [out, "", False, ""]
    try:
        exec(check, {"out": out, "ns": ns, "src": src})
        return [out, "", True, ""]
    except AssertionError as e:
        return [out, "", False, str(e)]
    except Exception:
        return [out, "", False, "Something the exercise needs is missing. Read the task again and compare it with your code."]
`;
const ready = import(PYODIDE).then(m => m.loadPyodide()).then(py => { py.runPython(RUNNER); postMessage({ ready: true }); return py; })
  .catch(e => postMessage({ failed: String(e) }));
onmessage = async ({ data }) => {
  const py = await ready;
  if (!py) return;
  try { await py.loadPackagesFromImports(data.src); } catch { /* the import error in the output explains it */ }
  postMessage({ started: data.id });
  const f = py.globals.get("run_exercise"), r = f(data.src, data.check);
  const [out, err, ok, msg] = r.toJs(); r.destroy(); f.destroy();
  postMessage({ id: data.id, out, err, ok, msg });
};
