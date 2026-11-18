function twoSum(num: number[], alvo: number) {
    for (let i=0; i< num.length; i++) {
        for (let j=1; j<num.length; j++) {
            if(num[i] + num[j] === alvo) {
                return [i,j]
            }
        }
    }

    return []
}

const result = twoSum([1, 2, 3, 4, 5, 2, 8], 5)
console.log('twoSum força bruta', result)


function twoSumMap(num: number[], alvo: number) {
    const map = new Map<number, number>()

    for (let i=0; i<num.length; i++) {
        const complemento = alvo - num[i]
        if(map.has(complemento)) {
            return [map.get(complemento), i]
        }
        map.set(num[i], i)
        console.log('map', map)
    }

    return []
}

const resultMap = twoSumMap([1, 2, 3, 4, 5, 2, 8], 5)
console.log('twoSum com map', resultMap)